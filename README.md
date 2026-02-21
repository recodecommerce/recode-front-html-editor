# Re{code} Front HTML Editor

> WordPress plugin — Inline frontend HTML editor powered by CodeMirror.

[![WordPress Plugin Version](https://img.shields.io/badge/version-3.4.3-blue)](https://wordpress.org/plugins/recode-front-html-editor/)
[![License: GPL v2](https://img.shields.io/badge/License-GPLv2-blue.svg)](https://www.gnu.org/licenses/gpl-2.0.html)
[![Requires WP](https://img.shields.io/badge/WordPress-5.9%2B-blue)](https://wordpress.org/)
[![Requires PHP](https://img.shields.io/badge/PHP-7.4%2B-purple)](https://www.php.net/)

Edit `post_content` in-place directly on the frontend of your WordPress site — with a full CodeMirror editor, format toolbar, keyboard shortcuts, and live preview. No page reload. No backend switching.

---

## Features

- **Live in-place editing** — click Edit, change HTML, hit Save → page updates in place
- **CodeMirror 5** — HTML/CSS/JS syntax highlighting, auto-close tags, bracket matching
- **Format toolbar** — Bold, Italic, Strike, Highlight, Code, H2, H3, P, Blockquote, UL, OL, Link, Image
- **Keyboard shortcuts** — `Ctrl+E` (open/close), `Ctrl+S` (save), `Escape` (cancel), `Ctrl+B/I/K`
- **Element Picker** — click any DOM element to get its CSS selector with ancestor breadcrumb navigation
- **Dark & Light themes** — Dracula / Eclipse, configurable in Settings
- **Configurable selector** — choose from theme presets or enter any custom CSS selector
- **Secure** — nonce, per-post `edit_post` capability check, `wp_kses_post` sanitization

## Installation

```bash
# Via WP-CLI
wp plugin install recode-front-html-editor --activate

# Or manually
cd /path/to/wp-content/plugins
git clone https://github.com/recodecommerce/recode-front-html-editor.git
```

Then go to **Settings → Front HTML Editor** and configure the content selector for your theme.

## SVN / WordPress.org Deployment

```bash
# First time: check out the SVN repository
svn co https://plugins.svn.wordpress.org/recode-front-html-editor svn-rfhe

# Copy trunk files
cp -r plugin-files/. svn-rfhe/trunk/

# Create a new tag for the release
cp -r svn-rfhe/trunk/ svn-rfhe/tags/3.4.3/

# Commit
cd svn-rfhe
svn add --force .
svn ci -m "Release 3.4.3"
```

## Repository Structure

```
recode-front-html-editor/
├── recode-front-html-editor.php   # Main plugin file
├── uninstall.php                  # Clean removal
├── readme.txt                     # WordPress.org readme
├── index.php                      # Directory listing protection
├── assets/
│   ├── editor.js                  # Frontend JS (jQuery + CodeMirror)
│   ├── editor.css                 # Frontend CSS
│   └── index.php
└── languages/
    └── index.php
```

## Security

| Check | Implementation |
|-------|---------------|
| AJAX nonce | `check_ajax_referer('rfhe_nonce', 'nonce')` |
| Per-post capability | `current_user_can('edit_post', $post_id)` |
| Content sanitization | `wp_kses_post()` |
| Output escaping | `esc_html()`, `esc_attr()`, `esc_url()` |
| Visibility | Toolbar only rendered for users with edit rights |

## Changelog

### 3.4.3
- **Security:** `ajax_get_content` now checks `edit_post($post_id)` instead of generic `edit_posts`
- **Fix:** Body padding-top scoped to `body.rfhe-active` (no longer breaks all themes)
- **Fix:** Pick button colors now respect dark/light theme
- **Fix:** CSS version comment aligned with plugin version
- **Fix:** Replaced `$_GET['settings-updated']` with `settings_errors()`
- **Added:** `load_plugin_textdomain()` — strings are translatable
- **Added:** `uninstall.php`, `index.php` security files, missing plugin header fields

### 3.4.0
- Element Picker with ancestor breadcrumb navigation
- Format toolbar and keyboard shortcuts
- Dark/light theme support
- Settings page with configurable selector

## License

GPL v2 or later — https://www.gnu.org/licenses/gpl-2.0.html

© [re{code}commerce](https://recodecommerce.com)
