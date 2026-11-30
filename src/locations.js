// Nationwide administrative selector. Original 46 locations retain their measured weather mappings.
// Newly added districts are resolved to their own KMA grid on the server; no representative-city fallback.
export const DEFAULT_LOCATION_ID = 'suwon';
export const PROVINCES = [
  {
    "ko": "서울특별시",
    "en": "Seoul"
  },
  {
    "ko": "부산광역시",
    "en": "Busan"
  },
  {
    "ko": "대구광역시",
    "en": "Daegu"
  },
  {
    "ko": "인천광역시",
    "en": "Incheon"
  },
  {
    "ko": "광주광역시",
    "en": "Gwangju"
  },
  {
    "ko": "대전광역시",
    "en": "Daejeon"
  },
  {
    "ko": "울산광역시",
    "en": "Ulsan"
  },
  {
    "ko": "세종특별자치시",
    "en": "Sejong"
  },
  {
    "ko": "경기도",
    "en": "Gyeonggi-do"
  },
  {
    "ko": "강원특별자치도",
    "en": "Gangwon-do"
  },
  {
    "ko": "충청북도",
    "en": "Chungcheongbuk-do"
  },
  {
    "ko": "충청남도",
    "en": "Chungcheongnam-do"
  },
  {
    "ko": "전북특별자치도",
    "en": "Jeonbuk-do"
  },
  {
    "ko": "전라남도",
    "en": "Jeollanam-do"
  },
  {
    "ko": "경상북도",
    "en": "Gyeongsangbuk-do"
  },
  {
    "ko": "경상남도",
    "en": "Gyeongsangnam-do"
  },
  {
    "ko": "제주특별자치도",
    "en": "Jeju-do"
  }
];
export const LOCATIONS = [
  {
    "id": "suwon",
    "name": "수원시",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "province": "경기도",
    "airRegion": "경기남부"
  },
  {
    "id": "seoul",
    "name": "서울시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "province": "서울특별시",
    "airRegion": "서울특별시"
  },
  {
    "id": "incheon",
    "name": "인천시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "province": "인천광역시",
    "airRegion": "인천광역시"
  },
  {
    "id": "busan",
    "name": "부산시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "province": "부산광역시",
    "airRegion": "부산광역시"
  },
  {
    "id": "daegu",
    "name": "대구시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "province": "대구광역시",
    "airRegion": "대구광역시"
  },
  {
    "id": "daejeon",
    "name": "대전시",
    "nx": 67,
    "ny": 100,
    "airStation": "둔산동",
    "province": "대전광역시",
    "airRegion": "대전광역시"
  },
  {
    "id": "gwangju",
    "name": "광주시",
    "nx": 58,
    "ny": 74,
    "airStation": "농성동",
    "province": "광주광역시",
    "airRegion": "광주광역시"
  },
  {
    "id": "ulsan",
    "name": "울산시",
    "nx": 102,
    "ny": 84,
    "airStation": "신정동",
    "province": "울산광역시",
    "airRegion": "울산광역시"
  },
  {
    "id": "sejong",
    "name": "세종시",
    "nx": 66,
    "ny": 103,
    "airStation": "한솔동",
    "province": "세종특별자치시",
    "airRegion": "세종특별자치시"
  },
  {
    "id": "jeju",
    "name": "제주시",
    "nx": 52,
    "ny": 38,
    "airStation": "이도동",
    "province": "제주특별자치도",
    "airRegion": "제주"
  },
  {
    "id": "yongin",
    "name": "용인시",
    "nx": 64,
    "ny": 119,
    "airStation": "김량장동",
    "province": "경기도",
    "airRegion": "경기남부"
  },
  {
    "id": "seongnam",
    "name": "성남시",
    "nx": 62,
    "ny": 123,
    "airStation": "수내동",
    "province": "경기도",
    "airRegion": "경기남부"
  },
  {
    "id": "anyang",
    "name": "안양시",
    "nx": 59,
    "ny": 123,
    "airStation": "안양6동",
    "province": "경기도",
    "airRegion": "경기남부"
  },
  {
    "id": "ansan",
    "name": "안산시",
    "nx": 58,
    "ny": 121,
    "airStation": "고잔동",
    "province": "경기도",
    "airRegion": "경기남부"
  },
  {
    "id": "hwaseong",
    "name": "화성시",
    "nx": 57,
    "ny": 119,
    "airStation": "남양읍",
    "province": "경기도",
    "airRegion": "경기남부"
  },
  {
    "id": "pyeongtaek",
    "name": "평택시",
    "nx": 62,
    "ny": 114,
    "airStation": "비전동",
    "province": "경기도",
    "airRegion": "경기남부"
  },
  {
    "id": "goyang",
    "name": "고양시",
    "nx": 57,
    "ny": 128,
    "airStation": "행신동",
    "province": "경기도",
    "airRegion": "경기북부"
  },
  {
    "id": "paju",
    "name": "파주시",
    "nx": 56,
    "ny": 131,
    "airStation": "금촌동",
    "province": "경기도",
    "airRegion": "경기북부"
  },
  {
    "id": "uijeongbu",
    "name": "의정부시",
    "nx": 61,
    "ny": 130,
    "airStation": "의정부동",
    "province": "경기도",
    "airRegion": "경기북부"
  },
  {
    "id": "bucheon",
    "name": "부천시",
    "nx": 57,
    "ny": 125,
    "airStation": "중2동",
    "province": "경기도",
    "airRegion": "경기남부"
  },
  {
    "id": "gimpo",
    "name": "김포시",
    "nx": 55,
    "ny": 128,
    "airStation": "사우동",
    "province": "경기도",
    "airRegion": "경기남부"
  },
  {
    "id": "namyangju",
    "name": "남양주시",
    "nx": 64,
    "ny": 128,
    "airStation": "금곡동",
    "province": "경기도",
    "airRegion": "경기북부"
  },
  {
    "id": "chuncheon",
    "name": "춘천시",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "province": "강원특별자치도",
    "airRegion": "강원영서"
  },
  {
    "id": "wonju",
    "name": "원주시",
    "nx": 76,
    "ny": 122,
    "airStation": "중앙동",
    "province": "강원특별자치도",
    "airRegion": "강원영서"
  },
  {
    "id": "gangneung",
    "name": "강릉시",
    "nx": 92,
    "ny": 131,
    "airStation": "옥천동",
    "province": "강원특별자치도",
    "airRegion": "강원영동"
  },
  {
    "id": "cheongju",
    "name": "청주시",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "province": "충청북도",
    "airRegion": "충북"
  },
  {
    "id": "chungju",
    "name": "충주시",
    "nx": 76,
    "ny": 114,
    "airStation": "칠금동",
    "province": "충청북도",
    "airRegion": "충북"
  },
  {
    "id": "cheonan",
    "name": "천안시",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "province": "충청남도",
    "airRegion": "충남"
  },
  {
    "id": "asan",
    "name": "아산시",
    "nx": 60,
    "ny": 110,
    "airStation": "온양1동",
    "province": "충청남도",
    "airRegion": "충남"
  },
  {
    "id": "gongju",
    "name": "공주시",
    "nx": 63,
    "ny": 102,
    "airStation": "중학동",
    "province": "충청남도",
    "airRegion": "충남"
  },
  {
    "id": "jeonju",
    "name": "전주시",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "province": "전북특별자치도",
    "airRegion": "전북"
  },
  {
    "id": "gunsan",
    "name": "군산시",
    "nx": 56,
    "ny": 92,
    "airStation": "소룡동",
    "province": "전북특별자치도",
    "airRegion": "전북"
  },
  {
    "id": "iksan",
    "name": "익산시",
    "nx": 60,
    "ny": 91,
    "airStation": "남중동",
    "province": "전북특별자치도",
    "airRegion": "전북"
  },
  {
    "id": "mokpo",
    "name": "목포시",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "province": "전라남도",
    "airRegion": "전남"
  },
  {
    "id": "yeosu",
    "name": "여수시",
    "nx": 73,
    "ny": 66,
    "airStation": "문수동",
    "province": "전라남도",
    "airRegion": "전남"
  },
  {
    "id": "suncheon",
    "name": "순천시",
    "nx": 70,
    "ny": 70,
    "airStation": "장천동",
    "province": "전라남도",
    "airRegion": "전남"
  },
  {
    "id": "pohang",
    "name": "포항시",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "province": "경상북도",
    "airRegion": "경북"
  },
  {
    "id": "gumi",
    "name": "구미시",
    "nx": 84,
    "ny": 96,
    "airStation": "원평동",
    "province": "경상북도",
    "airRegion": "경북"
  },
  {
    "id": "gyeongju",
    "name": "경주시",
    "nx": 100,
    "ny": 91,
    "airStation": "성건동",
    "province": "경상북도",
    "airRegion": "경북"
  },
  {
    "id": "andong",
    "name": "안동시",
    "nx": 91,
    "ny": 106,
    "airStation": "명륜동",
    "province": "경상북도",
    "airRegion": "경북"
  },
  {
    "id": "changwon",
    "name": "창원시",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "province": "경상남도",
    "airRegion": "경남"
  },
  {
    "id": "gimhae",
    "name": "김해시",
    "nx": 95,
    "ny": 77,
    "airStation": "동상동",
    "province": "경상남도",
    "airRegion": "경남"
  },
  {
    "id": "jinju",
    "name": "진주시",
    "nx": 81,
    "ny": 75,
    "airStation": "상봉동",
    "province": "경상남도",
    "airRegion": "경남"
  },
  {
    "id": "geoje",
    "name": "거제시",
    "nx": 90,
    "ny": 69,
    "airStation": "고현동",
    "province": "경상남도",
    "airRegion": "경남"
  },
  {
    "id": "tongyeong",
    "name": "통영시",
    "nx": 87,
    "ny": 68,
    "airStation": "무전동",
    "province": "경상남도",
    "airRegion": "경남"
  },
  {
    "id": "seogwipo",
    "name": "서귀포시",
    "nx": 52,
    "ny": 33,
    "airStation": "동홍동",
    "province": "제주특별자치도",
    "airRegion": "제주"
  },
  {
    "id": "kr-0001",
    "name": "종로구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0002",
    "name": "중구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0003",
    "name": "용산구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0004",
    "name": "성동구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0005",
    "name": "광진구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0006",
    "name": "동대문구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0007",
    "name": "중랑구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0008",
    "name": "성북구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0009",
    "name": "강북구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0010",
    "name": "도봉구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0011",
    "name": "노원구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0012",
    "name": "은평구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0013",
    "name": "서대문구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0014",
    "name": "마포구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0015",
    "name": "양천구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0016",
    "name": "강서구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0017",
    "name": "구로구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0018",
    "name": "금천구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0019",
    "name": "영등포구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0020",
    "name": "동작구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0021",
    "name": "관악구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0022",
    "name": "서초구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0023",
    "name": "강남구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0024",
    "name": "송파구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0025",
    "name": "강동구",
    "province": "서울특별시",
    "nx": 60,
    "ny": 127,
    "airStation": "종로구",
    "airRegion": "서울특별시",
    "approximate": true
  },
  {
    "id": "kr-0026",
    "name": "중구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0027",
    "name": "서구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0028",
    "name": "동구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0029",
    "name": "영도구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0030",
    "name": "부산진구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0031",
    "name": "동래구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0032",
    "name": "남구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0033",
    "name": "북구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0034",
    "name": "해운대구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0035",
    "name": "사하구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0036",
    "name": "금정구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0037",
    "name": "강서구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0038",
    "name": "연제구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0039",
    "name": "수영구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0040",
    "name": "사상구",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0041",
    "name": "기장군",
    "province": "부산광역시",
    "nx": 98,
    "ny": 76,
    "airStation": "연산동",
    "airRegion": "부산광역시",
    "approximate": true
  },
  {
    "id": "kr-0042",
    "name": "중구",
    "province": "대구광역시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "airRegion": "대구광역시",
    "approximate": true
  },
  {
    "id": "kr-0043",
    "name": "동구",
    "province": "대구광역시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "airRegion": "대구광역시",
    "approximate": true
  },
  {
    "id": "kr-0044",
    "name": "서구",
    "province": "대구광역시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "airRegion": "대구광역시",
    "approximate": true
  },
  {
    "id": "kr-0045",
    "name": "남구",
    "province": "대구광역시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "airRegion": "대구광역시",
    "approximate": true
  },
  {
    "id": "kr-0046",
    "name": "북구",
    "province": "대구광역시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "airRegion": "대구광역시",
    "approximate": true
  },
  {
    "id": "kr-0047",
    "name": "수성구",
    "province": "대구광역시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "airRegion": "대구광역시",
    "approximate": true
  },
  {
    "id": "kr-0048",
    "name": "달서구",
    "province": "대구광역시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "airRegion": "대구광역시",
    "approximate": true
  },
  {
    "id": "kr-0049",
    "name": "달성군",
    "province": "대구광역시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "airRegion": "대구광역시",
    "approximate": true
  },
  {
    "id": "kr-0050",
    "name": "군위군",
    "province": "대구광역시",
    "nx": 89,
    "ny": 90,
    "airStation": "수창동",
    "airRegion": "대구광역시",
    "approximate": true
  },
  {
    "id": "kr-0051",
    "name": "중구",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0052",
    "name": "동구",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0053",
    "name": "미추홀구",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0054",
    "name": "연수구",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0055",
    "name": "남동구",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0056",
    "name": "부평구",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0057",
    "name": "계양구",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0058",
    "name": "서구",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0059",
    "name": "강화군",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0060",
    "name": "옹진군",
    "province": "인천광역시",
    "nx": 55,
    "ny": 124,
    "airStation": "구월동",
    "airRegion": "인천광역시",
    "approximate": true
  },
  {
    "id": "kr-0061",
    "name": "동구",
    "province": "광주광역시",
    "nx": 58,
    "ny": 74,
    "airStation": "농성동",
    "airRegion": "광주광역시",
    "approximate": true
  },
  {
    "id": "kr-0062",
    "name": "서구",
    "province": "광주광역시",
    "nx": 58,
    "ny": 74,
    "airStation": "농성동",
    "airRegion": "광주광역시",
    "approximate": true
  },
  {
    "id": "kr-0063",
    "name": "남구",
    "province": "광주광역시",
    "nx": 58,
    "ny": 74,
    "airStation": "농성동",
    "airRegion": "광주광역시",
    "approximate": true
  },
  {
    "id": "kr-0064",
    "name": "북구",
    "province": "광주광역시",
    "nx": 58,
    "ny": 74,
    "airStation": "농성동",
    "airRegion": "광주광역시",
    "approximate": true
  },
  {
    "id": "kr-0065",
    "name": "광산구",
    "province": "광주광역시",
    "nx": 58,
    "ny": 74,
    "airStation": "농성동",
    "airRegion": "광주광역시",
    "approximate": true
  },
  {
    "id": "kr-0066",
    "name": "동구",
    "province": "대전광역시",
    "nx": 67,
    "ny": 100,
    "airStation": "둔산동",
    "airRegion": "대전광역시",
    "approximate": true
  },
  {
    "id": "kr-0067",
    "name": "중구",
    "province": "대전광역시",
    "nx": 67,
    "ny": 100,
    "airStation": "둔산동",
    "airRegion": "대전광역시",
    "approximate": true
  },
  {
    "id": "kr-0068",
    "name": "서구",
    "province": "대전광역시",
    "nx": 67,
    "ny": 100,
    "airStation": "둔산동",
    "airRegion": "대전광역시",
    "approximate": true
  },
  {
    "id": "kr-0069",
    "name": "유성구",
    "province": "대전광역시",
    "nx": 67,
    "ny": 100,
    "airStation": "둔산동",
    "airRegion": "대전광역시",
    "approximate": true
  },
  {
    "id": "kr-0070",
    "name": "대덕구",
    "province": "대전광역시",
    "nx": 67,
    "ny": 100,
    "airStation": "둔산동",
    "airRegion": "대전광역시",
    "approximate": true
  },
  {
    "id": "kr-0071",
    "name": "중구",
    "province": "울산광역시",
    "nx": 102,
    "ny": 84,
    "airStation": "신정동",
    "airRegion": "울산광역시",
    "approximate": true
  },
  {
    "id": "kr-0072",
    "name": "남구",
    "province": "울산광역시",
    "nx": 102,
    "ny": 84,
    "airStation": "신정동",
    "airRegion": "울산광역시",
    "approximate": true
  },
  {
    "id": "kr-0073",
    "name": "동구",
    "province": "울산광역시",
    "nx": 102,
    "ny": 84,
    "airStation": "신정동",
    "airRegion": "울산광역시",
    "approximate": true
  },
  {
    "id": "kr-0074",
    "name": "북구",
    "province": "울산광역시",
    "nx": 102,
    "ny": 84,
    "airStation": "신정동",
    "airRegion": "울산광역시",
    "approximate": true
  },
  {
    "id": "kr-0075",
    "name": "울주군",
    "province": "울산광역시",
    "nx": 102,
    "ny": 84,
    "airStation": "신정동",
    "airRegion": "울산광역시",
    "approximate": true
  },
  {
    "id": "kr-0076",
    "name": "세종특별자치시",
    "province": "세종특별자치시",
    "nx": 66,
    "ny": 103,
    "airStation": "한솔동",
    "airRegion": "세종특별자치시",
    "approximate": true
  },
  {
    "id": "kr-0077",
    "name": "광명시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0078",
    "name": "동두천시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0079",
    "name": "과천시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0080",
    "name": "구리시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0081",
    "name": "오산시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0082",
    "name": "시흥시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0083",
    "name": "군포시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0084",
    "name": "의왕시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0085",
    "name": "하남시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0086",
    "name": "이천시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0087",
    "name": "안성시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0088",
    "name": "광주시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0089",
    "name": "양주시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0090",
    "name": "포천시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0091",
    "name": "여주시",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0092",
    "name": "연천군",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0093",
    "name": "가평군",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0094",
    "name": "양평군",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0095",
    "name": "수원시 장안구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0096",
    "name": "수원시 권선구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0097",
    "name": "수원시 팔달구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0098",
    "name": "수원시 영통구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0099",
    "name": "성남시 수정구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0100",
    "name": "성남시 중원구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0101",
    "name": "성남시 분당구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0102",
    "name": "안양시 만안구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0103",
    "name": "안양시 동안구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0104",
    "name": "안산시 상록구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0105",
    "name": "안산시 단원구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0106",
    "name": "고양시 덕양구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0107",
    "name": "고양시 일산동구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0108",
    "name": "고양시 일산서구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0109",
    "name": "용인시 처인구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0110",
    "name": "용인시 기흥구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0111",
    "name": "용인시 수지구",
    "province": "경기도",
    "nx": 60,
    "ny": 121,
    "airStation": "인계동",
    "airRegion": "경기남부",
    "approximate": true
  },
  {
    "id": "kr-0112",
    "name": "동해시",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0113",
    "name": "태백시",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0114",
    "name": "속초시",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0115",
    "name": "삼척시",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0116",
    "name": "홍천군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0117",
    "name": "횡성군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0118",
    "name": "영월군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0119",
    "name": "평창군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0120",
    "name": "정선군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0121",
    "name": "철원군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0122",
    "name": "화천군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0123",
    "name": "양구군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0124",
    "name": "인제군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0125",
    "name": "고성군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0126",
    "name": "양양군",
    "province": "강원특별자치도",
    "nx": 73,
    "ny": 134,
    "airStation": "중앙로",
    "airRegion": "강원영서",
    "approximate": true
  },
  {
    "id": "kr-0127",
    "name": "제천시",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0128",
    "name": "보은군",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0129",
    "name": "옥천군",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0130",
    "name": "영동군",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0131",
    "name": "증평군",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0132",
    "name": "진천군",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0133",
    "name": "괴산군",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0134",
    "name": "음성군",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0135",
    "name": "단양군",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0136",
    "name": "청주시 상당구",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0137",
    "name": "청주시 서원구",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0138",
    "name": "청주시 흥덕구",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0139",
    "name": "청주시 청원구",
    "province": "충청북도",
    "nx": 69,
    "ny": 106,
    "airStation": "복대동",
    "airRegion": "충북",
    "approximate": true
  },
  {
    "id": "kr-0140",
    "name": "보령시",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0141",
    "name": "서산시",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0142",
    "name": "논산시",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0143",
    "name": "계룡시",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0144",
    "name": "당진시",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0145",
    "name": "금산군",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0146",
    "name": "부여군",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0147",
    "name": "서천군",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0148",
    "name": "청양군",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0149",
    "name": "홍성군",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0150",
    "name": "예산군",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0151",
    "name": "태안군",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0152",
    "name": "천안시 동남구",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0153",
    "name": "천안시 서북구",
    "province": "충청남도",
    "nx": 63,
    "ny": 110,
    "airStation": "성황동",
    "airRegion": "충남",
    "approximate": true
  },
  {
    "id": "kr-0154",
    "name": "정읍시",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0155",
    "name": "남원시",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0156",
    "name": "김제시",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0157",
    "name": "완주군",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0158",
    "name": "진안군",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0159",
    "name": "무주군",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0160",
    "name": "장수군",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0161",
    "name": "임실군",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0162",
    "name": "순창군",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0163",
    "name": "고창군",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0164",
    "name": "부안군",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0165",
    "name": "전주시 완산구",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0166",
    "name": "전주시 덕진구",
    "province": "전북특별자치도",
    "nx": 63,
    "ny": 89,
    "airStation": "노송동",
    "airRegion": "전북",
    "approximate": true
  },
  {
    "id": "kr-0167",
    "name": "나주시",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0168",
    "name": "광양시",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0169",
    "name": "담양군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0170",
    "name": "곡성군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0171",
    "name": "구례군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0172",
    "name": "고흥군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0173",
    "name": "보성군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0174",
    "name": "화순군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0175",
    "name": "장흥군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0176",
    "name": "강진군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0177",
    "name": "해남군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0178",
    "name": "영암군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0179",
    "name": "무안군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0180",
    "name": "함평군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0181",
    "name": "영광군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0182",
    "name": "장성군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0183",
    "name": "완도군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0184",
    "name": "진도군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0185",
    "name": "신안군",
    "province": "전라남도",
    "nx": 50,
    "ny": 67,
    "airStation": "용당동",
    "airRegion": "전남",
    "approximate": true
  },
  {
    "id": "kr-0186",
    "name": "김천시",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0187",
    "name": "영주시",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0188",
    "name": "영천시",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0189",
    "name": "상주시",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0190",
    "name": "문경시",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0191",
    "name": "경산시",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0192",
    "name": "의성군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0193",
    "name": "청송군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0194",
    "name": "영양군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0195",
    "name": "영덕군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0196",
    "name": "청도군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0197",
    "name": "고령군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0198",
    "name": "성주군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0199",
    "name": "칠곡군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0200",
    "name": "예천군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0201",
    "name": "봉화군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0202",
    "name": "울진군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0203",
    "name": "울릉군",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0204",
    "name": "포항시 남구",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0205",
    "name": "포항시 북구",
    "province": "경상북도",
    "nx": 102,
    "ny": 94,
    "airStation": "장흥동",
    "airRegion": "경북",
    "approximate": true
  },
  {
    "id": "kr-0206",
    "name": "사천시",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0207",
    "name": "밀양시",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0208",
    "name": "양산시",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0209",
    "name": "의령군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0210",
    "name": "함안군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0211",
    "name": "창녕군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0212",
    "name": "고성군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0213",
    "name": "남해군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0214",
    "name": "하동군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0215",
    "name": "산청군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0216",
    "name": "함양군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0217",
    "name": "거창군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0218",
    "name": "합천군",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0219",
    "name": "창원시 의창구",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0220",
    "name": "창원시 성산구",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0221",
    "name": "창원시 마산합포구",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0222",
    "name": "창원시 마산회원구",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  },
  {
    "id": "kr-0223",
    "name": "창원시 진해구",
    "province": "경상남도",
    "nx": 90,
    "ny": 77,
    "airStation": "용지동",
    "airRegion": "경남",
    "approximate": true
  }
];
export const getLocation = id => LOCATIONS.find(location => location.id === id) ?? null;
