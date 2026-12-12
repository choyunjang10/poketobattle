# POKÉ//DUEL

PC와 모바일 브라우저에서 플레이하는 2인 실시간 포켓몬 아레나 팬게임 프로토타입입니다.

## 현재 포함된 기능

- 피카츄, 파이리, 꼬부기, 이상해씨, 이브이, 팬텀 중 파트너 선택
- 방 코드 생성 및 방 코드 입장
- Supabase Realtime Broadcast로 위치·공격·피격 이벤트 전달
- Presence로 방 참가자 확인 및 2인 제한
- 90초 대전, HP, 일반 공격, 특수 공격, 대시
- PC 키보드 조작 및 모바일 가상 조이스틱 / 버튼
- GitHub Pages 정적 배포 지원

## 1. Supabase 설정

1. [Supabase](https://supabase.com/)에서 새 프로젝트를 생성합니다.
2. 프로젝트 대시보드의 **Project Settings → API**에서 Project URL과 브라우저 공개 키(anon 또는 publishable key)를 복사합니다.
3. `config.js` 파일을 열고 다음 두 값을 입력합니다.

```js
window.GAME_CONFIG = {
  SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
  SUPABASE_KEY: "YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY"
};
```

4. 변경된 파일을 저장하고 GitHub 저장소에 올립니다.

**중요:** `service_role` 또는 `sb_secret_` 키를 `config.js`에 넣으면 안 됩니다. 브라우저에 공개해도 되는 anon/publishable 키만 사용하세요.

이 프로토타입은 Supabase Realtime의 공개 채널을 사용하므로 별도 테이블이나 SQL 마이그레이션은 필요하지 않습니다. Supabase 프로젝트에서 Realtime 기능을 사용할 수 있어야 합니다.

## 2. GitHub Pages 배포

1. GitHub에서 새 저장소를 만듭니다.
2. `index.html`, `style.css`, `app.js`, `config.js` 파일을 저장소 최상위에 업로드합니다.
3. 저장소의 **Settings → Pages**에서 배포 소스를 `Deploy from a branch`로 설정하고 `main` / `/ (root)`를 선택합니다.
4. 배포가 완료되면 표시되는 GitHub Pages 주소를 친구와 공유합니다.
5. 두 사람 모두 같은 주소로 접속한 뒤, 한 명은 `새 방 만들기`, 다른 한 명은 같은 방 코드로 `코드로 입장`을 누릅니다.

## 조작법

### PC

- 이동: `W A S D` 또는 방향키
- 일반 공격: `J`
- 특수 공격: `K`
- 대시: `Shift`

### 모바일

- 왼쪽 가상 조이스틱: 이동
- DASH: 짧은 순간 이동
- SKILL: 특수 공격
- ATTACK: 일반 공격

## 게임 규칙

- 90초 안에 상대의 HP를 0으로 만들면 승리합니다.
- 제한 시간이 끝나면 남은 HP가 높은 쪽이 승리합니다.
- 포켓몬마다 이동 속도, HP, 공격력, 투사체 속도가 다릅니다.
- 특수 공격은 강력하지만 재사용 대기시간이 깁니다.

## 프로토타입 한계

현재 버전은 브라우저끼리 상태와 이벤트를 동기화하는 팬게임 프로토타입입니다. 데미지 판정을 클라이언트에서 처리하므로 치트 방지, 서버 권위 판정, 랭킹·계정 저장, 매치메이킹은 포함하지 않습니다. 공개 경쟁 서비스로 확장하려면 서버 측 게임 로직과 검증이 필요합니다.

## 이미지 및 권리 안내

포켓몬 공식 아트워크는 PokeAPI의 공개 스프라이트 저장소 URL을 참조해 불러옵니다. 이미지는 게임 플레이 시 외부 네트워크 연결이 필요하며, 오프라인 플레이를 위한 로컬 이미지 파일은 포함하지 않았습니다. Pokémon 및 관련 캐릭터는 Nintendo, Creatures, GAME FREAK의 상표·저작물이며 본 프로젝트는 비공식 팬 제작물로 어떠한 공식 제휴도 없습니다.
