# L²F / Sys — Home Pessoal & Hub de Projetos (Cloudflare Pages)

Projeto estático independente para publicação no GitHub Pages e Cloudflare Pages.

## Estrutura
- `index.html` — Página principal pública da **L²F / Sys** (Serviços, Método `DADOS -> LÓGICA -> AÇÃO`, Arquitetura e Contato).
- `hub/index.html` — Hub privado de atalhos (`/hub/`), pronto para ser protegido pelo **Cloudflare Access**.
- `styles.css` — Estilos dark mode (`#0A0D12` / `#1B2330`, cantos retos `0px`, `Archivo` + `IBM Plex Mono`), zero dependências de build.
- `favicon.svg` / `site.webmanifest` — Ícone vetorial das 3 barras modulares e manifesto PWA.
- `_headers` — Headers de segurança HTTP e `noindex` para `/hub/*` e `/brand/*` no Cloudflare Pages.
- `brand/` — Kit enxuto da marca (`brand-overview.md`, `palette.json`, `tokens.css`, `l2f-sys-symbol.svg`).

## Teste Local Rápido
No PowerShell, dentro desta pasta (`home_pessoal/`):
```powershell
python -m http.server 8090
```
Depois acesse `http://127.0.0.1:8090` e `http://127.0.0.1:8090/hub/`.

## Antes de Publicar
1. Em `index.html`, substitua `contato@seudominio.com.br`, LinkedIn e GitHub pelos seus links reais.
2. Em `hub/index.html`, substitua `portal.seudominio.com.br` pelo subdomínio real quando configurar seu domínio.
3. Suba apenas a pasta `home_pessoal/` (via upload direto ou repositório privado exclusivo) no **Cloudflare Pages**.
