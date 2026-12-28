# 강호행 江湖行

군에서 버려진 낭인이 객잔에서 밥값을 갚다가, 찢어진 비급 일곱 장을 찾아 강호로 나서는 도트 무협 액션 게임입니다.
평타와 초식을 직접 눌러 싸우고, 어떤 초식을 네 칸에 넣을지는 메뉴에서 고릅니다.

## 입체 수련
[3D로 직접 수련](https://dltkdwhdhkd-design.github.io/gangho/trail/) · [자동 시연](https://dltkdwhdhkd-design.github.io/gangho/trail/?auto=1) · [Unity 프로젝트](Unity/)

웹 미리보기와 Unity 프로젝트는 동일한 인물, 지형 배치와 소품 데이터를 사용합니다. 수련 기록은 본편 저장에 영향을 주지 않습니다.

## 청풍골 빙결 수련
[게임에서 자동 시연](https://dltkdwhdhkd-design.github.io/gangho/?hd2d=1&frost=replay) · [직접 수련](https://dltkdwhdhkd-design.github.io/gangho/?hd2d=1&frost=play) · [영상으로 보기](https://dltkdwhdhkd-design.github.io/gangho/frost.html)

제목 화면에서 청풍골 빙결 수련을 선택하면 자동으로 시연합니다. 이동하거나 무공을 선택하면 직접 조작합니다. 기본 키는 이동 WASD, 빙백신장 U 또는 1, 빙하세계 I 또는 2입니다. 무사를 누르면 그 대상을 조준합니다. 수련은 저장하지 않으며 본편의 무공 습득이나 보상에 영향을 주지 않습니다.

본편 HD-2D 시점은 야외 길과 마을, 실내, 월드맵에 맞춰 달라집니다. 설정에서 시점을 ‘높게’로 바꾸면 넓게 내려다볼 수 있습니다. 지역에 따라 산수 배경과 초목, 꽃잎, 눈발, 햇살이 달라집니다.

평타와 무공에는 공격 판정에 따라 검흔, 창끝 궤적, 팔괘 문양을 그립니다. 투사체와 돌진은 잔광이 따라가며, 막기와 튕겨내기에는 금빛 불꽃이 튑니다. 본편 빙백신장과 빙하세계는 경직된 적을 밀어내지 않고 기존 경직 시간 동안 얼립니다. 수련의 사거리와 지속 시간은 시연에 맞춰 별도로 설정했습니다.

## 조작
- 이동 W A S D 또는 방향키, 대화 E, 메뉴 O (전투 중에는 Esc), 지도 M
- 평타 J, 경공 K, 막기 L (맞기 직전에 누르면 튕겨내기), 금창약 H
- 초식 U I O P 또는 1 2 3 4
- 휴대폰과 태블릿은 화면 버튼으로 조작합니다.

## 강호와 생활
- 구파일방과 오대세가 열다섯 세력: 구화성 동문의 구파 회관, 서문의 세가 거리에서 대표에게 비무를 청합니다.
- 비무: 이기면 상대 물건 중 하나를 고릅니다. 세력 대표는 하루 한 번 다시 겨룰 수 있습니다.
- 제작: 대장간, 약방, 부뚜막, 작업대. 사냥과 벌목은 청풍골, 낚시는 나루터, 청풍골 계곡, 구화성 연못.
- 집: 청하진 복덕방에서 사고, 집 안에서 B 키로 꾸밉니다. 침상에서 자면 하루가 지납니다.
- 호감: 윤설, 소연하, 당소연, 모용설, 남궁선, 백랑, 혁련하. 호감이 쌓이면 사연이 차례로 열리고, 호감 70에 셋째 사연까지 보면 고백, 연인 호감 100과 옥가락지, 집이 있으면 혼인. 연인은 마지막 싸움에 달려온다. 철우는 셋째 사연 뒤에 의형제.
- 세력: 정파, 사파, 마교 평판이 따로 쌓인다. 천하비무 뒤에 정파, 사파, 마교, 낭인 중 하나를 골라 길과 결말이 갈린다.
- 호칭: 이야기와 생활로 호칭을 얻어 상태 메뉴에서 바꾼다. 천하비무 등록 뒤에는 별호를 직접 지을 수 있다.
- 무공 트리: 경지가 오를 때마다 1점, 검 도 창 권 심공 신법 여섯 갈래.

## 소스 구조 (빌드 없이 그대로 실행)
- `js/battle.js` 전투, `js/data.js` 초식과 무기, `js/foes.js` 적
- `js/field.js` 걷기, `js/mapview.js` 미니맵과 전체 지도, `js/maps.js` 지도, `js/tiles.js` 타일과 소품
- `js/ctx.js`, `js/story1.js`, `js/story2.js`, `js/routes.js`, `js/part4.js`, `js/part7.js`, `js/part8.js`, `js/part9.js` 이야기와 대사, `js/bonds.js` 인연 사연, `js/cg.js` 이벤트 화면
- `js/items.js` 물건, 제작법, 가구, 무공 트리 자료, `js/life.js` 생활 체계, `js/clandata.js`와 `js/clans.js` 세력
- `js/dialog.js` 대화창, `js/ui.js` 메뉴와 상점, `js/state.js` 저장과 능력치
- `tools/` 자동 시험 (`playthrough.cjs`, `reach.cjs`)과 에셋 정리 스크립트

## 일러스트 넣는 법
`python3 tools/art_in.py <그림 파일> <인물>_n` 으로 넣으면 WebP로 줄여 `assets/art/`에 저장하고 `list.json`에 등록합니다. 대화 화면에 바로 일러스트가 나옵니다. 주인공은 왼쪽, 상대는 오른쪽에 서고 오른쪽 그림은 좌우가 뒤집힙니다. 그림 크기는 세로 1024×1536입니다.
인물 이름은 `js/ctx.js`의 WHO 표를 따릅니다 (gwak, baek, yun, so, cheol 등). 주인공은 me 입니다.

## 출처
- 도트 그림, 음악, 효과음: [Ninja Adventure Asset Pack](https://pixel-boy.itch.io/ninja-adventure-asset-pack) by Pixel-boy & AAA (CC0)
- 글꼴: [갈무리](https://github.com/quiple/galmuri) by Quiple (SIL OFL 1.1)

## 프로그램으로 실행

윈도우 설치 파일과 압축 파일은 저장소의 Releases에 있습니다. 게임 코드는 웹판과 같은 것을 쓰고, `desktop/`은 Electron으로 감싸는 껍데기만 담고 있습니다.

- 게임을 고칠 곳은 언제나 맨 위의 `js`, `css`, `assets`입니다. `desktop/game`은 빌드할 때 복사되는 사본입니다.
- 새 버전 내기: `desktop/package.json`의 version을 올리고 같은 번호로 `v1.0.1` 같은 태그를 올리면 GitHub Actions가 윈도우에서 빌드하고 실행 시험까지 한 뒤 Releases에 올립니다.
- 저장은 `%APPDATA%/강호행`에 남아서 다시 설치해도 지워지지 않습니다. 웹판 저장은 파일로 저장한 뒤 프로그램에서 저장 파일 불러오기로 옮깁니다.
- F11 또는 Alt+Enter로 전체 화면을 켜고 끕니다.

## 자유 모드

새로 시작할 때 방식에서 자유를 고르면 이야기 없이 강호를 삽니다. 코드는 `js/free.js`(소속, 임무, 직위, 세력 다툼), `js/sect.js`(내 문파), `js/evil.js`(악행과 악명), `js/freedata.js`(세력과 문구)입니다. 시험은 `tools/free_test.cjs`입니다.

- 히로인, 호감도, 결혼, 인연 사연은 이야기 모드와 같은 것을 씁니다. 자유 모드에서는 이야기 단계를 끝난 상태(`end`)로 두고 시작합니다.
- 겁탈 같은 성폭력은 넣지 않습니다. 습격과 학살에서 아이는 대상이 아닙니다.

## 강호 전도

`js/world.js`가 중국 지도 크기의 걸어 다니는 전체 지도를 만든다(1286×1053칸). 위치와 길은 `js/worlddata.js`에 있고, 문파 본거지와 도시는 `js/base.js`가 처음 들어갈 때 만든다. 이야기 모드는 1장이 시작되면 같은 지도를 쓸 수 있다. 점검은 `tools/world_test.cjs`.

## 다시 그린 도트

`docs/pixel-background.md`, `docs/pixel-effects.md`, `docs/pixel-characters.md`가 ChatGPT 요청서고 `tools/pixel_doc.py`가 게임 자료로 만든다. 받은 시트는 `tools/sprite_in.py`로 잘라 `assets/hd/`에 넣는다. 거기 있는 그림이 기본 그림을 대신한다.

## 강호의 살림

- `js/artdata.js`, `js/arts.js`: 세력별 초식과 심법, 사사, 대련, 견식, 잔권 해독, 기연, 고서점.
- `js/party.js`: 동료 합류, 동행, 집터 일, 초식 전수.
- `js/jianghu.js`: 세력 관계, 원한과 복수, 적대, 화해, 강호 사건, 세력 흥망. 이야기 모드에서도 돈다.
- 점검은 `tools/jh_test.cjs free|story`.
