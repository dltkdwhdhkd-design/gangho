# 강호행 · 입체 수련

Unity 6 LTS 6000.0.85f2와 URP 17.0.4용 프로젝트입니다. 첫 지역은 청풍골입니다. 저장 데이터에 접근하지 않는 독립 수련 빌드입니다.

[3D 웹 미리보기](https://dltkdwhdhkd-design.github.io/gangho/trail/) · [자동 시연](https://dltkdwhdhkd-design.github.io/gangho/trail/?auto=1) · [기존 본편](https://dltkdwhdhkd-design.github.io/gangho/)

## 열기

1. 활성화된 Unity 6 에디터가 있는 환경에서 Unity Hub에 이 폴더를 추가합니다. Assets, Packages, ProjectSettings가 한 폴더 안에 있어야 합니다.
2. 처음 열 때 패키지 설치와 셰이더 컴파일을 기다립니다. Assets/Editor/Setup.cs가 URP 설정과 빌드 목록을 구성합니다. 다시 적용하려면 Gangho 메뉴에서 Configure URP를 선택합니다.
3. Assets/Scenes/Cheongpung.unity를 열고 Play를 누릅니다. 실행하면 Journey가 카메라, 라이트, 지형, 캐릭터를 만듭니다. 시작 맵과 자동 시연은 Gangho 객체의 Inspector에서 바꿀 수 있습니다.
4. 빌드는 설치된 플랫폼 모듈을 선택한 후 Gangho 메뉴에서 Build current platform을 실행합니다. Linux, Windows, macOS, Web을 지원 대상으로 설정했습니다. 빌드 결과의 기본 폴더는 Builds입니다.

| 조작 | 기능 |
|---|---|
| WASD, 방향키 | 카메라 기준 이동 |
| 마우스 오른쪽 드래그 | 카메라 회전 |
| J, K | 근접 베기, 경공 |
| U, I | 단일 빙백신장, 광역 빙하세계 |
| M, E | 지역 선택, 연결된 출입구 근처에서 이동 |
| R, Space | 지역 다시 시작, 청풍골 자동 시연 또는 직접 조작 |

웹 미리보기는 Three.js로 같은 Martial.bytes와 World.json을 그립니다. 화면을 드래그해 시점을 바꾸고 상단 목록으로 이동합니다. H로 인터페이스를 숨깁니다. 유니티 플레이어의 렌더링, 성능과 다를 수 있습니다.

## 범위와 검증

기존 강호행의 b48a126 기준 지역 78개에서 타일과 통행 가능 여부, 소품 위치, 출입구를 가져왔습니다. 수련용으로 단순화된 지역이며 고저차와 소품 종류가 원본과 다릅니다. 청풍골의 수련 구역, 산과 나무, 길은 별도로 배치했습니다. 출입구는 현재 목록에 있는 목적지만 연결합니다. 본편의 동적 월드맵, 이야기, NPC 대화, 퀘스트, 소지품, 저장 및 전체 무공·적 명단은 이식 범위에 포함되지 않습니다.

런타임 스크립트는 Unity 6에 포함된 Roslyn과 UnityEngine 참조로 컴파일했습니다. 에디터 라이선스 부재로 Unity Play, 셰이더와 에디터 초기화 코드, 플랫폼 빌드는 검증하지 못했습니다. 웹 미리보기로 실제 모델과 대표 지역을 확인했습니다.

## 모델 수정

- Tools/sculpt.py가 의복, 머리, 팔다리, 무기, 결정, 나무, 지붕과 가구 메시를 생성합니다. Python 3와 NumPy로 `python Tools/sculpt.py Assets/Resources`를 실행합니다.
- Blender 4.3에서 `blender -b --factory-startup --python Tools/blender_import.py -- /tmp/Gangho.blend`를 실행하면 정점색과 관절 원점을 포함하는 편집본을 생성합니다. 블렌더에서 수정한 내용은 게임 데이터로 자동 반영되지 않습니다.
- Tools/Atlas.json은 원본 지역 스냅샷입니다. 전체 저장소가 있으면 저장소 루트의 정적 서버와 Playwright 환경에서 `node Unity/Tools/atlas.cjs`로 다시 추출할 수 있습니다. 이때 기본 서버 주소는 http://127.0.0.1:3181/ 입니다.
- `python Tools/dress.py`로 배치 데이터를 생성하고 `python Tools/verify.py`로 참조와 인덱스를 검사합니다.

배경은 기존 강호행 리소스를 사용하고 글꼴은 갈무리14를 사용합니다. 라이선스는 Assets/Resources/LICENSE-OFL.txt에 있습니다.
