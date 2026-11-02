<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- Learner progress lives in `src/lib/store.tsx` behind a storage adapter (localStorage now); swap the adapter for a database later instead of touching pages.
- Speech (TTS/recognition) is isolated in `src/lib/speech.ts` so cloud services can replace browser APIs.
- Nav items are defined once in `src/lib/nav.ts`; each needs a matching route file.
