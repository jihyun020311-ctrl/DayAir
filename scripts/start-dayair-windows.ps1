param(
  [string]$ServerExe,
  [string]$ModelFile,
  [ValidateSet('Auto','CPU')][string]$Device='Auto',
  [ValidateRange(1024,65535)][int]$AppPort=8080,
  [ValidateRange(1024,65535)][int]$ModelPort=8191,
  [switch]$Run
)
$ErrorActionPreference='Stop'
if(!$Run){Write-Output 'npm start';return}
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
. (Join-Path $PSScriptRoot 'runtime-policy.ps1')
if($AppPort -eq $ModelPort){throw '사이트와 모델의 포트 번호는 서로 달라야 합니다.'}
$previousLocation=Get-Location
$keys=@('GEMMA_BASE_URL','GEMMA_MODEL','GEMMA_API_KEY','LLAMA_API_KEY','PORT','GGML_CUDA_ENABLE_UNIFIED_MEMORY','GEMMA_TIMEOUT_MS')
$previous=@{};foreach($key in $keys){$previous[$key]=[Environment]::GetEnvironmentVariable($key,'Process')}
$native=$null;$appProcess=$null
try{
  Set-Location -LiteralPath $root
  $ModelFile=Resolve-DayAirModel -Root $root -ModelFile $ModelFile
  if(!(Test-Path -LiteralPath 'dist\index.html')){throw 'npm run build를 먼저 실행해 주세요.'}
  foreach($port in @($AppPort,$ModelPort)){
    $listener=New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback,$port)
    try{$listener.Start()}catch{throw "$port 포트를 사용할 수 없습니다."}finally{$listener.Stop()}
  }
  $local=Join-Path $root '.local'
  New-Item -ItemType Directory -Path $local -Force | Out-Null
  $selection=Select-DayAirRuntime -Device $Device -ServerExe $ServerExe -Local $local
  $mode=$selection.Mode;$ServerExe=$selection.File
  $bytes=New-Object byte[] 32
  $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
  try{$rng.GetBytes($bytes)}finally{$rng.Dispose()}
  $token=([BitConverter]::ToString($bytes)).Replace('-','').ToLowerInvariant()
  $env:GEMMA_BASE_URL="http://127.0.0.1:$ModelPort/v1/"
  $env:GEMMA_MODEL='dayair-gemma-4-e4b-q4'
  $env:GEMMA_API_KEY=$token;$env:LLAMA_API_KEY=$token;$env:PORT="$AppPort"
  [Environment]::SetEnvironmentVariable('GGML_CUDA_ENABLE_UNIFIED_MEMORY',$null,'Process')
  foreach($attempt in 1..2){
    Assert-DayAirMemory $mode
    $env:GEMMA_TIMEOUT_MS=if($mode -eq 'CPU'){'600000'}else{'90000'}
    Write-Host "DayAir 모델 준비 중 ($mode)..."
    $nativeArgs=Get-DayAirArguments -Mode $mode -ModelFile $ModelFile -Port $ModelPort
    try{
      $native=Start-Process -FilePath $ServerExe -ArgumentList $nativeArgs -WorkingDirectory (Split-Path -Parent $ServerExe) -WindowStyle Hidden -PassThru
      $timer=[Diagnostics.Stopwatch]::StartNew();$ready=$false
      while($timer.Elapsed.TotalSeconds -lt 600){
        if($native.HasExited){throw '모델 실행 프로그램이 종료되었습니다.'}
        try{
          $models=Invoke-RestMethod -Uri ($env:GEMMA_BASE_URL+'models') -Headers @{Authorization="Bearer $token"} -TimeoutSec 3
          if($models.data.id -contains $env:GEMMA_MODEL){$ready=$true;break}
        }catch{}
        Start-Sleep -Seconds 2
      }
      if(!$ready){throw '모델 준비 시간이 10분을 넘었습니다.'}
      break
    }catch{
      if($native -and !$native.HasExited){Stop-Process -Id $native.Id -Force -ErrorAction SilentlyContinue;$native.WaitForExit()}
      if($mode -eq 'CPU'){throw}
      Write-Host 'CPU로 다시 시작합니다.'
      $mode='CPU';$ServerExe=Get-DayAirRuntime -Kind CPU -Local $local;Assert-DayAirRuntime $ServerExe
    }
  }
  $appProcess=Start-Process -FilePath (Get-Command node).Source -ArgumentList @('--env-file-if-exists=.env','server/index.mjs') -WorkingDirectory $root -WindowStyle Hidden -PassThru
  $siteReady=$false
  foreach($tick in 1..30){
    if($appProcess.HasExited){throw 'DayAir 사이트를 시작하지 못했습니다.'}
    try{
      if((Invoke-WebRequest -Uri "http://127.0.0.1:$AppPort/" -UseBasicParsing -TimeoutSec 1).StatusCode -eq 200){$siteReady=$true;break}
    }catch{}
    Start-Sleep -Seconds 1
  }
  if(!$siteReady){throw 'DayAir 사이트가 응답하지 않습니다.'}
  Write-Host "DayAir: http://127.0.0.1:$AppPort/ (종료: Ctrl+C)"
  Start-Process "http://127.0.0.1:$AppPort/"
  while(!$appProcess.WaitForExit(1000)){
    if($native.HasExited){throw '모델 실행이 중단되었습니다.'}
  }
  if($appProcess.ExitCode -ne 0){throw 'DayAir 사이트가 종료되었습니다.'}
}catch{
  Write-Host $_.Exception.Message -ForegroundColor Red
  exit 1
}finally{
  if($appProcess -and !$appProcess.HasExited){Stop-Process -Id $appProcess.Id -Force -ErrorAction SilentlyContinue}
  if($native -and !$native.HasExited){Stop-Process -Id $native.Id -Force -ErrorAction SilentlyContinue}
  foreach($key in $keys){[Environment]::SetEnvironmentVariable($key,$previous[$key],'Process')}
  Set-Location -LiteralPath $previousLocation.Path
}
