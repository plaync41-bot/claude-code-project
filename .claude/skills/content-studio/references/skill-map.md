# 연결된 스킬 지도

설치 위치는 `~/.claude/skills/<이름>/`. 환경 설정 스크립트가 고정된 커밋에서 내려받는다.

표시: **자동**은 설명까지 목록에 보인다. **이름**은 이름만 보이지만 부를 수 있다. **직접**은 사용자가 `/이름`으로 부르거나, 파일을 직접 읽어 쓴다.

| 저장소 | 콘텐츠에서 하는 일 | 스킬 |
|---|---|---|
| bradautomates/claude-video | 영상을 프레임과 자막으로 본다 | 자동: `watch` |
| hypit-ai/hypit | AI 생성 소재로 영상을 연출한다 | 자동: `hypit` (형식별 연출법은 `references/playbooks/`) |
| heygen-com/hyperframes | HTML로 영상을 만들고 렌더한다 | 자동: `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`, `slideshow`, `remotion-to-hyperframes`, `motion-doctrine`, `cut-the-curve`, `seam-craft`, `captions-overlay`, `oversized-cursor` · 이름: `figma` · 직접: `changelog-video`(HeyGen 사내 브랜드 전용), `agent-wrapped`(대화 기록 결산 영상) |
| coreyhaines31/marketingskills | 기획, 카피, SNS, 광고 | 자동: `content-strategy`, `social`, `video`, `image`, `copywriting`, `copy-editing`, `ad-creative`, `marketing-psychology`, `customer-research` · 이름: 나머지 44개 (`ads`, `launch`, `offers`, `emails`, `seo-audit`, `influencer-marketing`, `reverse-engineer-marketing` 등) |
| blader/humanizer | 영어 글의 AI 티 제거. 한국어는 `humanize-korean` | 자동: `humanizer` |
| obra/superpowers | 계획, 디버깅, 완료 확인 | 자동: `writing-plans`, `systematic-debugging`, `verification-before-completion` · 이름: 나머지 · 직접: `using-superpowers`, `brainstorming` |
| mattpocock/skills | 질문으로 다듬기, 조사, 글쓰기 | 직접: `grill-me`, `handoff`, `retro`, `writing-fragments`, `writing-shape`, `writing-beats` 등 · 이름: `grilling`, `research`, `prototype`, `writing-for-agents`, `matt-code-review` 등 |
| JuliusBrussee/caveman | 답변을 아주 짧게 | 직접: `caveman` 등 22개 |
| DietrichGebert/ponytail | 코드를 가장 작게 | 직접: `ponytail` 등 7개 |
| 사용자가 준 "AI 직원 여덟 명" 팩 | 짧은 홍보 영상, 첫 문장, 잘된 것 뜯기 | 자동: `crew-video`, `crew-hook`, `crew-breakdown` |

## 알아 둘 것

- "AI 직원 여덟 명" 팩에서 영상에 쓰는 셋만 스킬로 두었다. 강점·프롬프트·한 장·지도·저울 직원과 기본기는 영상에 쓸 기준만 `craft.md`와 `SKILL.md`에 옮겼고, 출근부(조직도)는 뺐다. 세 스킬의 원본은 plaync41-bot/claude-code-project의 `.claude/skills`에 있다.
- 플러그인에 딸린 자동 실행 훅은 설치하지 않았다. `caveman`과 `ponytail`의 훅은 모든 대화의 말투를 바꾸고, `superpowers`의 훅은 모든 답변 앞에 스킬 확인을 강제한다. 훅이 없어서 `caveman-stats`는 동작하지 않는다.
- `caveman-setup`, `caveman-discover`, `caveman-evidence-review`, `caveman-manage`, `caveman-optimize`는 유료 Caveman Cloud용이다. `caveman-compress`는 파일 내용을 모델 제공사로 보낸다. 사용자가 원할 때만 쓴다.
- mattpocock의 `code-review`는 Claude Code 기본 명령과 이름이 겹쳐 `matt-code-review`로 설치한다.
- mattpocock의 `in-progress`(초안)와 `misc` 폴더 스킬도 설치하지만 직접 부를 때만 쓴다. `git-guardrails-claude-code`는 git 명령을 막는 훅을 추가하므로 사용자가 원할 때만 실행한다.
- `watch`로 유튜브 화면을 받으려면 네트워크 설정에서 `*.googlevideo.com`을 허용해야 한다. 막혀 있으면 사용자에게 영상 파일을 받아 분석한다. 자막이 없는 영상은 음성 인식 설정이 따로 필요하다.
