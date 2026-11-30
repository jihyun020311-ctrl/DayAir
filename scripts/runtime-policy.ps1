# 배포 실행기의 공통 함수. 이 파일을 읽는 것만으로 다운로드하거나 모델을 실행하지 않습니다.
function Resolve-DayAirModel([string]$Root,[string]$ModelFile){
  if(!$ModelFile){$ModelFile=Join-Path $Root 'dayair-trained-Q4_0.gguf'}
  elseif(![IO.Path]::IsPathRooted($ModelFile)){$ModelFile=Join-Path $Root $ModelFile}
  if(!(Test-Path -LiteralPath $ModelFile -PathType Leaf)){
    throw '학습 모델이 없습니다. DayAir 폴더에 dayair-trained-Q4_0.gguf를 넣은 뒤 npm start로 실행해 주세요.'
  }
  if([IO.Path]::GetExtension($ModelFile) -ne '.gguf'){throw 'GGUF 모델 파일이 필요합니다.'}
  $stream=[IO.File]::OpenRead($ModelFile)
  try{
    $magic=New-Object byte[] 4
    if($stream.Length -lt 24 -or $stream.Read($magic,0,4) -ne 4 -or [Text.Encoding]::ASCII.GetString($magic) -ne 'GGUF'){
      throw 'GGUF 모델 헤더가 올바르지 않습니다. 변환이 완료된 dayair-trained-Q4_0.gguf를 넣어 주세요.'
    }
  }finally{$stream.Dispose()}
  # Fine-tuned weights have their own size/hash; llama-server validates the model itself.
  return (Resolve-Path -LiteralPath $ModelFile).Path
}

function Invoke-DayAirProbe([string]$File,[string]$Arguments){
  $info=New-Object Diagnostics.ProcessStartInfo
  $info.FileName=(Resolve-Path -LiteralPath $File).Path;$info.Arguments=$Arguments
  $info.WorkingDirectory=Split-Path -Parent $info.FileName
  $info.UseShellExecute=$false;$info.CreateNoWindow=$true
  $info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
  $probe=New-Object Diagnostics.Process;$probe.StartInfo=$info
  try{
    [void]$probe.Start();$out=$probe.StandardOutput.ReadToEndAsync();$err=$probe.StandardError.ReadToEndAsync()
    if(!$probe.WaitForExit(15000)){$probe.Kill();throw '실행 파일 확인 시간이 초과되었습니다.'}
    if($probe.ExitCode -ne 0){throw '실행 파일 또는 필요한 DLL을 사용할 수 없습니다.'}
    return $out.Result+$err.Result
  }finally{$probe.Dispose()}
}
function Assert-DayAirRuntime([string]$File){
  if(!$File -or !(Test-Path -LiteralPath $File -PathType Leaf)){throw '모델 실행 파일을 찾을 수 없습니다.'}
  if((Invoke-DayAirProbe $File '--version') -notmatch 'b11669|620d2225'){throw 'llama.cpp b11669 실행 파일과 같은 버전의 DLL이 필요합니다.'}
}
function Assert-DayAirMemory([string]$Mode){
  $required=if($Mode -eq 'CPU'){8}else{4}
  $available=(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024/1024
  if($available -lt $required){throw ("메모리가 부족합니다. {0} 실행에는 여유 RAM {1}GB 이상이 필요합니다(현재 {2:N1}GB). 다른 프로그램을 닫고 다시 실행해 주세요." -f $Mode,$required,$available)}
}
function Select-DayAirRuntime([string]$Device,[string]$ServerExe,[string]$Local){
  $mode='CPU'
  if($Device -ne 'CPU' -and (Get-Command nvidia-smi -ErrorAction SilentlyContinue)){
    try{
      $free=& nvidia-smi --query-gpu=memory.free --format=csv,noheader,nounits 2>$null
      if($LASTEXITCODE -eq 0 -and ($free | Where-Object {$_ -match '^\s*\d+\s*$' -and [int]$_ -ge 1024})){$mode='CUDA'}
    }catch{}
  }
  if($mode -eq 'CUDA'){
    try{
      if(!$ServerExe){$ServerExe=Get-DayAirRuntime -Kind CUDA -Local $Local}
      Assert-DayAirRuntime $ServerExe
      if((Invoke-DayAirProbe $ServerExe '--list-devices') -notmatch 'CUDA\d*\s*:'){throw 'CUDA 장치가 확인되지 않았습니다.'}
    }catch{Write-Host 'CUDA를 사용할 수 없어 CPU 실행으로 전환합니다.';$mode='CPU';$ServerExe=$null}
  }
  if($mode -eq 'CPU'){
    if(!$ServerExe){$ServerExe=Get-DayAirRuntime -Kind CPU -Local $Local}
    try{Assert-DayAirRuntime $ServerExe}catch{
      $ServerExe=Get-DayAirRuntime -Kind CPU -Local $Local;Assert-DayAirRuntime $ServerExe
    }
  }
  return @{Mode=$mode;File=$ServerExe}
}
function Get-DayAirArguments([string]$Mode,[string]$ModelFile,[int]$Port){
  $arguments=@('--model',('"'+$ModelFile+'"'),'--alias','dayair-gemma-4-e4b-q4','--host','127.0.0.1','--port',"$Port",
    '--ctx-size','4096','--parallel','1','--flash-attn','off','--jinja','--reasoning-budget','0',
    '--n-predict','512','--cache-prompt','--cache-ram','0','--ctx-checkpoints','0','--no-webui','--no-slots')
  if($Mode -eq 'CPU'){
    $threads=[Math]::Max(1,[Math]::Min(8,[Math]::Floor([Environment]::ProcessorCount/2)))
    $arguments+=@('--device','none','--gpu-layers','0','--no-op-offload','--fit','off','--batch-size','64','--ubatch-size','32','--threads',"$threads",'--prio','-1')
  }else{$arguments+=@('--gpu-layers','auto','--fit','on','--fit-target','1024','--fit-ctx','4096','--batch-size','128','--ubatch-size','64')}
  return $arguments
}
function Receive-DayAirFile([string]$Url,[string]$Target,[string]$Hash){
  if(Test-Path -LiteralPath $Target){
    if((Get-FileHash -LiteralPath $Target -Algorithm SHA256).Hash.ToLowerInvariant() -eq $Hash){return}
    throw "기존 파일이 손상되었거나 버전이 다릅니다. 이 파일을 삭제한 뒤 다시 실행해 주세요: $Target"
  }
  New-Item -ItemType Directory -Path (Split-Path -Parent $Target) -Force | Out-Null
  $partial=$Target+'.download'
  Write-Host ('다운로드 중: '+[IO.Path]::GetFileName($Target)+' / 중단되면 다음 실행에서 이어받습니다.')
  if(!(Get-Command curl.exe -ErrorAction SilentlyContinue)){throw 'Windows의 curl.exe가 필요합니다. Windows 업데이트 후 다시 실행해 주세요.'}
  & curl.exe --fail --location --retry 3 --connect-timeout 30 --speed-time 120 --speed-limit 1024 --continue-at - --output $partial $Url
  if($LASTEXITCODE -ne 0){throw '다운로드가 완료되지 않았습니다. 인터넷 연결을 확인한 뒤 다시 실행해 주세요.'}
  if((Get-FileHash -LiteralPath $partial -Algorithm SHA256).Hash.ToLowerInvariant() -ne $Hash){
    Remove-Item -LiteralPath $partial -Force
    throw '다운로드 파일 검증에 실패했습니다. 다시 실행하면 새로 받습니다.'
  }
  Move-Item -LiteralPath $partial -Destination $Target
}
function Get-DayAirRuntime([ValidateSet('CUDA','CPU')][string]$Kind,[string]$Local){
  $dir=Join-Path $Local ('llama-b11669-'+$Kind.ToLowerInvariant())
  $assets=if($Kind -eq 'CPU'){
    @(@{Name='llama-b11669-bin-win-cpu-x64.zip';Hash='37b3efcf962847ca869745fd4ccf7f5e7e8dacfeff9fa3523b4ca8cdc66d632b'})
  }else{
    @(@{Name='llama-b11669-bin-win-cuda-12.4-x64.zip';Hash='c2da1f73ed176ae093ac5aceb978a7b167a16113f6d74c6789eeaee2135cb8dc'},
      @{Name='cudart-llama-bin-win-cuda-12.4-x64.zip';Hash='8c79a9b226de4b3cacfd1f83d24f962d0773be79f1e7b75c6af4ded7e32ae1d6'})
  }
  $ready=Join-Path $dir 'ready-b11669'
  if(!(Test-Path -LiteralPath $ready)){
    foreach($asset in $assets){
      $zip=Join-Path $Local ('downloads\'+$asset.Name)
      Receive-DayAirFile -Url ('https://github.com/ggml-org/llama.cpp/releases/download/b11669/'+$asset.Name) -Target $zip -Hash $asset.Hash
      New-Item -ItemType Directory -Path $dir -Force | Out-Null
      Expand-Archive -LiteralPath $zip -DestinationPath $dir -Force
    }
    # 이번 설치용 폴더 안에서만 실행 파일을 찾습니다.
    $exe=@(Get-ChildItem -LiteralPath $dir -Filter 'llama-server.exe' -File -Recurse)
    if($exe.Count -ne 1){throw '실행 파일 압축을 정상적으로 풀지 못했습니다.'}
    [IO.File]::WriteAllText($ready,$exe[0].FullName)
  }
  $candidate=[IO.File]::ReadAllText($ready).Trim()
  if(![IO.Path]::GetFullPath($candidate).StartsWith([IO.Path]::GetFullPath($dir)+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw '저장된 실행 파일 경로가 올바르지 않습니다.'}
  return $candidate
}
