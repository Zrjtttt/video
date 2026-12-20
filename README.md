# Text2Video — GitHub Pages bootstrap

This package deploys the **Vikado** browser video editor to GitHub Pages.

## Why Vikado

Vikado is a local-first browser editor. Its frontend is built with Vite, React and TypeScript. It supports a multi-track timeline, video/audio/image import, effects, transitions, text, subtitles and browser-side MP4 export through WebCodecs. This makes it a better fit for GitHub Pages than a Next.js application that requires server API routes.

Upstream project: https://github.com/koneb71/vikado  
Upstream license: MIT. The workflow preserves the upstream license in the published site.

## What this first package does

- GitHub Actions checks out this repository.
- It downloads the upstream Vikado source during the build.
- It builds the `web/` frontend as a static Vite site.
- It configures the correct GitHub Pages base path.
- It deploys the static build to GitHub Pages.

**Important:** this is the deployment/bootstrap step. It publishes the upstream editor, not yet a rebranded Text2Video product. In the next development step we will bring the Vikado source into this repository so that we can change the UI, add our text-to-storyboard workflow, and own the application code directly.

## Install

1. Create a new GitHub repository, for example `text2video`.
2. Unzip this package.
3. Upload the contents of the unzipped folder to the **root** of your repository. Make sure `.github/workflows/pages.yml` is included.
4. Commit the files to the `main` branch.
5. Open **Settings → Pages**.
6. Set **Build and deployment → Source** to **GitHub Actions**.
7. Open the **Actions** tab and watch the `Deploy Vikado editor to GitHub Pages` workflow.
8. When it finishes, open **Settings → Pages → Visit site**.

For a project repository, the expected address is:
`https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`

## What works on GitHub Pages

- The editor UI and browser preview.
- Importing local video, audio and image files.
- Editing clips on the timeline.
- Browser-side MP4 export where the browser supports WebCodecs and the required codecs.

The editor stores projects/media locally in the browser (IndexedDB/OPFS). Clearing browser storage can remove local projects, so export or back up important work.

## What does not work on GitHub Pages alone

GitHub Pages is static hosting. It cannot run Vikado's optional Rust/FFmpeg render service or server APIs.

- Choose **This device / browser export** when exporting.
- The optional **Render service** export needs a separately hosted Vikado Rust service. It is not included in this Pages deployment.
- No user accounts, shared cloud projects, central media storage or server-side rendering are provided by this first step.
- Do not put private API keys in frontend code or GitHub Pages files. Anything shipped to the browser is public.

## Browser requirements

Use a current Chromium-based browser (Chrome or Edge recommended) for the best WebCodecs support. Browser export performance depends on the user's device, source media and output settings.

## Next development steps

1. Import the Vikado source into this repository instead of cloning upstream during every build.
2. Rebrand the interface as Text2Video and add Russian/English localization.
3. Add a prompt-to-storyboard module using deterministic rules (no AI required initially).
4. Add stock search through a safe proxy/backend or use providers that explicitly support public browser access. Never expose a private API key in the frontend.
5. Convert the generated storyboard into a Vikado project.
6. Test browser MP4 export on Chrome, Edge and Safari; provide a server-render fallback only if we later host a backend.

## Licensing

Vikado is distributed under the MIT License. This package does not remove or replace the upstream license. The workflow copies the upstream `LICENSE` into the published artifact as `VIKADO-LICENSE.txt`.

Before commercial distribution, review the licenses of all bundled dependencies and media sources, and retain all required notices.
