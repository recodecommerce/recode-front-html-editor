jQuery(document).ready(function ($) {

    var theme    = rfheData.theme || 'dark';
    var isDirty  = false;
    var isEditing = false;
    var $target  = null;
    var originalHTML = '';

    var $bar         = $('#rfhe-bar');
    var $editBtn     = $('#rfhe-edit-btn');
    var $editActions = $('#rfhe-edit-actions');
    var $saveBtn     = $('#rfhe-save-btn');
    var $cancelBtn   = $('#rfhe-cancel-btn');
    var $status      = $('#rfhe-status');
    var $pickBtn     = $('#rfhe-pick-btn');

    $('body').addClass('rfhe-active');

    // ── Debug ──────────────────────────────────────────────────────────────────

    var RFHE_DEBUG = true;
    function rfhelog() {
        if (!RFHE_DEBUG) return;
        var args = Array.prototype.slice.call(arguments);
        args.unshift('[RFHE]');
        console.log.apply(console, args);
    }

    rfhelog('Init v' + '3.6.8' + ' — theme:', theme);

    // ── Format toolbar ─────────────────────────────────────────────────────────

    function buildFmtHtml() {
        var html =
            '<div id="rfhe-fmt" class="rfhe-theme-' + theme + '">' +
                '<div class="rfhe-fmt-group">' +
                    '<button data-tag="strong" title="Bold (Ctrl+B)"><b>B</b></button>' +
                    '<button data-tag="em"     title="Italic (Ctrl+I)"><i>I</i></button>' +
                    '<button data-tag="s"      title="Strikethrough"><s>S</s></button>' +
                    '<button data-tag="mark"   title="Highlight">M</button>' +
                    '<button data-tag="code"   title="Inline code">&lt;/&gt;</button>' +
                '</div>' +
                '<div class="rfhe-fmt-sep"></div>' +
                '<div class="rfhe-fmt-group">' +
                    '<button data-wrap="h2" title="Heading 2">H2</button>' +
                    '<button data-wrap="h3" title="Heading 3">H3</button>' +
                    '<button data-wrap="p"  title="Paragraph">P</button>' +
                    '<button data-wrap="blockquote" title="Blockquote">&#10077;</button>' +
                '</div>' +
                '<div class="rfhe-fmt-sep"></div>' +
                '<div class="rfhe-fmt-group">' +
                    '<button data-action="ul"   title="Unordered list">&#8801;</button>' +
                    '<button data-action="ol"   title="Ordered list">1.</button>' +
                    '<button data-action="link" title="Insert link (Ctrl+K)">&#128279;</button>' +
                    '<button data-action="img"  title="Insert image">&#128444;</button>' +
                '</div>';

        var snippets = rfheData.snippets || [];
        if (snippets.length) {
            html += '<div class="rfhe-fmt-sep"></div><div class="rfhe-fmt-group rfhe-fmt-snippets">';
            snippets.forEach(function (s, i) {
                html += '<button data-snippet="' + i + '" class="rfhe-snippet-btn" title="' + escAttr(s.label) + '">' + escHtml(s.label) + '</button>';
            });
            html += '</div>';
        }

        html +=
                '<div class="rfhe-fmt-sep"></div>' +
                '<div class="rfhe-fmt-hints">' +
                    '<span>Ctrl+B</span><span>Ctrl+I</span><span>Ctrl+K</span><span>Ctrl+S</span>' +
                '</div>' +
            '</div>';
        return html;
    }

    // ── Textarea helpers ────────────────────────────────────────────────────────

    function getTA() { return document.getElementById('rfhe-textarea'); }

    function taInsertAround(open, close) {
        var ta    = getTA();
        var start = ta.selectionStart;
        var end   = ta.selectionEnd;
        var sel   = ta.value.substring(start, end);
        var replacement;
        if (sel.startsWith(open) && sel.endsWith(close)) {
            replacement = sel.slice(open.length, -close.length);
        } else {
            replacement = open + (sel || '') + close;
        }
        taReplace(ta, start, end, replacement, start + open.length, start + open.length + (sel ? sel.length : 0));
    }

    function taWrapBlock(tag) {
        var ta    = getTA();
        var start = ta.selectionStart;
        var end   = ta.selectionEnd;
        var sel   = ta.value.substring(start, end).trim();
        if (!sel) {
            // wrap current line
            var lineStart = ta.value.lastIndexOf('\n', start - 1) + 1;
            var lineEnd   = ta.value.indexOf('\n', end);
            if (lineEnd === -1) lineEnd = ta.value.length;
            sel = ta.value.substring(lineStart, lineEnd).trim();
            sel = sel.replace(/^<[a-z0-9]+[^>]*>([\s\S]*)<\/[a-z0-9]+>$/i, '$1').trim();
            var replacement = '<' + tag + '>' + sel + '</' + tag + '>';
            taReplace(ta, lineStart, lineEnd, replacement, lineStart, lineStart + replacement.length);
        } else {
            sel = sel.replace(/^<[a-z0-9]+[^>]*>([\s\S]*)<\/[a-z0-9]+>$/i, '$1').trim();
            var replacement = '<' + tag + '>' + sel + '</' + tag + '>';
            taReplace(ta, start, end, replacement, start, start + replacement.length);
        }
    }

    function taInsertLink() {
        var ta  = getTA();
        var sel = ta.value.substring(ta.selectionStart, ta.selectionEnd);
        var url = prompt('URL:', 'https://');
        if (!url) return;
        var txt = sel || prompt('Link text:', url) || url;
        var ins = '<a href="' + url + '">' + txt + '</a>';
        var pos = ta.selectionStart;
        taReplace(ta, ta.selectionStart, ta.selectionEnd, ins, pos + ins.length, pos + ins.length);
    }

    function taInsertImg() {
        var ta  = getTA();
        var url = prompt('Image URL:', 'https://');
        if (!url) return;
        var alt = prompt('Alt text:', '') || '';
        var ins = '<img src="' + url + '" alt="' + alt + '">';
        var pos = ta.selectionStart;
        taReplace(ta, pos, ta.selectionEnd, ins, pos + ins.length, pos + ins.length);
    }

    function taInsertList(type) {
        var ta    = getTA();
        var start = ta.selectionStart;
        var end   = ta.selectionEnd;
        var sel   = ta.value.substring(start, end);
        var lines = sel ? sel.split('\n').filter(function (l) { return l.trim(); }) : [''];
        var items = lines.map(function (l) { return '  <li>' + l.trim() + '</li>'; }).join('\n');
        var ins   = '<' + type + '>\n' + items + '\n</' + type + '>';
        taReplace(ta, start, end, ins, start + ins.length, start + ins.length);
    }

    function taInsertSnippet(code) {
        var ta     = getTA();
        var marker = '{|}';
        // Normalize line endings
        code       = code.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
        var idx    = code.indexOf(marker);
        var clean  = code.replace(marker, '');
        var start  = ta.selectionStart;
        var end    = ta.selectionEnd;
        var curPos = idx === -1 ? start + clean.length : start + idx;
        rfhelog('insertSnippet — marker idx:', idx, '| curPos:', curPos);
        taReplace(ta, start, end, clean, curPos, curPos);
    }

    function taReplace(ta, start, end, text, cursorStart, cursorEnd) {
        ta.value = ta.value.substring(0, start) + text + ta.value.substring(end);
        ta.setSelectionRange(cursorStart, cursorEnd);
        ta.focus();
        isDirty = true;
        setStatus('Modified', 'warn');
    }

    // ── Element Picker ─────────────────────────────────────────────────────────

    var isPicking    = false;
    var $highlighted = null;

    $pickBtn.on('click', function () {
        if (isPicking) { stopPicker(); return; }
        startPicker();
    });

    function startPicker() {
        isPicking = true;
        $pickBtn.text('✕ Cancel pick').addClass('rfhe-picking');
        $('body').addClass('rfhe-pick-mode');
        setStatus('Click on any content block to get its selector', 'info');

        $(document).on('mouseover.rfhe-pick', function (e) {
            if ($(e.target).closest('#rfhe-bar, #rfhe-pick-result').length) return;
            if ($highlighted) $highlighted.removeClass('rfhe-pick-hover');
            $highlighted = $(e.target);
            $highlighted.addClass('rfhe-pick-hover');
        });

        $(document).on('click.rfhe-pick', function (e) {
            if ($(e.target).closest('#rfhe-bar').length) return;
            e.preventDefault();
            e.stopPropagation();
            var el  = e.target;
            var sel = buildSelector(el);
            stopPicker();
            showPickerResult(sel, el);
        });
    }

    function stopPicker() {
        isPicking = false;
        $pickBtn.text('🎯 Pick element').removeClass('rfhe-picking');
        $('body').removeClass('rfhe-pick-mode');
        if ($highlighted) { $highlighted.removeClass('rfhe-pick-hover'); $highlighted = null; }
        $(document).off('mouseover.rfhe-pick click.rfhe-pick');
    }

    function buildSelector(el) {
        if (el.id) return '#' + el.id;
        var classes = Array.from(el.classList).filter(function (c) {
            return !c.startsWith('rfhe-') && document.querySelectorAll('.' + c).length === 1;
        });
        if (classes.length) return '.' + classes[0];
        if (el.classList.length) {
            var cls = Array.from(el.classList).filter(function (c) { return !c.startsWith('rfhe-'); });
            if (cls.length) return el.tagName.toLowerCase() + '.' + cls[0];
        }
        return el.tagName.toLowerCase();
    }

    function getAncestors(el) {
        var chain = [], cur = el;
        while (cur && cur.tagName && cur.tagName !== 'BODY' && cur.tagName !== 'HTML') {
            chain.push(cur);
            cur = cur.parentElement;
        }
        return chain;
    }

    function renderAncestorTag(node) {
        var t   = node.tagName.toLowerCase();
        if (node.id) return t + '#' + node.id;
        var cls = typeof node.className === 'string'
            ? node.className.trim().replace(/\s+/g, '.')
                .replace(/rfhe-[^.]*/g, '').replace(/\.+/g, '.').replace(/^\.|\.$/g, '')
            : '';
        return t + (cls ? '.' + cls.split('.')[0] : '');
    }

    function showPickerResult(sel, el) {
        $('#rfhe-pick-result').remove();
        var ancestors  = getAncestors(el);
        var currentIdx = 0;

        function currentSel() { return buildSelector(ancestors[currentIdx]); }

        function rebuildBreadcrumbs() {
            var html = '';
            ancestors.forEach(function (node, i) {
                html += '<span class="rfhe-crumb' + (i === currentIdx ? ' rfhe-crumb-active' : '') + '" data-idx="' + i + '">' + escHtml(renderAncestorTag(node)) + '</span>';
                if (i < ancestors.length - 1) html += '<span class="rfhe-crumb-sep">›</span>';
            });
            return html;
        }

        function update() {
            var s = currentSel();
            $('#rfhe-pick-breadcrumbs').html(rebuildBreadcrumbs());
            $('#rfhe-pick-sel').text(s);
            $('#rfhe-pick-breadcrumbs .rfhe-crumb').on('click', function () {
                currentIdx = parseInt($(this).data('idx'), 10);
                update();
            });
        }

        var html = '<div id="rfhe-pick-result">'
            + '<button id="rfhe-pick-close">✕</button>'
            + '<div class="rfhe-pick-title">🎯 Element found — click a parent to select it</div>'
            + '<div id="rfhe-pick-breadcrumbs"></div>'
            + '<div class="rfhe-pick-row">'
            + '  <span class="rfhe-pick-label">Selector:</span>'
            + '  <code id="rfhe-pick-sel"></code>'
            + '  <button id="rfhe-pick-copy">Copy</button>'
            + '  <a href="' + rfheData.settings_url + '" target="_blank" id="rfhe-pick-settings">Save in Settings →</a>'
            + '</div>'
            + '<button id="rfhe-pick-use">✓ Use this selector now (current session only)</button>'
            + '</div>';

        $('body').append(html);
        update();

        $('#rfhe-pick-copy').on('click', function () {
            navigator.clipboard.writeText(currentSel()).then(function () {
                $('#rfhe-pick-copy').text('Copied!');
                setTimeout(function () { $('#rfhe-pick-copy').text('Copy'); }, 2000);
            });
        });
        $('#rfhe-pick-use').on('click', function () {
            rfheData.selector = currentSel();
            setStatus('Selector: ' + currentSel(), 'ok');
            $('#rfhe-pick-result').remove();
        });
        $('#rfhe-pick-close').on('click', function () {
            $('#rfhe-pick-result').remove();
        });
    }

    // ── Find target ────────────────────────────────────────────────────────────

    function findTarget() {
        var $el = $(rfheData.selector || '.entry-content');
        if ($el.length) return $el.first();
        var fallbacks = ['.entry-content', '.post-content', '.wp-block-post-content', 'article .content', 'main article'];
        for (var i = 0; i < fallbacks.length; i++) {
            $el = $(fallbacks[i]);
            if ($el.length) return $el.first();
        }
        return null;
    }

    // ── Enter edit mode ────────────────────────────────────────────────────────

    $editBtn.on('click', function () {
        $target = findTarget();
        if (!$target) {
            setStatus('Content block not found. Use 🎯 Pick element.', 'error');
            showEditActions();
            return;
        }

        setStatus('Loading...', 'info');
        showEditActions();

        $.post(rfheData.ajax_url, {
            action:  'rfhe_get_content',
            post_id: rfheData.post_id,
            nonce:   rfheData.nonce,
        }, function (res) {
            if (!res.success) { setStatus('Load error', 'error'); return; }

            originalHTML = $target.html();
            $target.addClass('rfhe-editing');
            $target.html(
                '<div id="rfhe-editor-box" class="rfhe-theme-' + theme + '">' +
                    buildFmtHtml() +
                    '<textarea id="rfhe-textarea" class="rfhe-plain-textarea rfhe-theme-' + theme + '"></textarea>' +
                '</div>'
            );

            var ta = getTA();
            ta.value = res.data.content;
            ta.addEventListener('input', function () { isDirty = true; setStatus('Modified', 'warn'); });
            ta.focus();

            rfhelog('Edit opened — content length:', res.data.content.length);

            bindFmtBar();
            isEditing = true;
            $bar.addClass('rfhe-bar-editing').removeClass('rfhe-bar-preview');
            setStatus('Ready to edit', 'ok');

        }).fail(function () { setStatus('Network error', 'error'); });
    });

    // ── Format bar bindings ────────────────────────────────────────────────────

    function bindFmtBar() {
        $target.on('mousedown.rfhe', '#rfhe-fmt button', function (e) {
            e.preventDefault();
        });
        $target.on('click.rfhe', '#rfhe-fmt [data-tag]', function () {
            var tag = $(this).data('tag');
            taInsertAround('<' + tag + '>', '</' + tag + '>');
        });
        $target.on('click.rfhe', '#rfhe-fmt [data-wrap]', function () {
            taWrapBlock($(this).data('wrap'));
        });
        $target.on('click.rfhe', '#rfhe-fmt [data-action]', function () {
            var a = $(this).data('action');
            if (a === 'link') taInsertLink();
            if (a === 'img')  taInsertImg();
            if (a === 'ul')   taInsertList('ul');
            if (a === 'ol')   taInsertList('ol');
        });
        $target.on('click.rfhe', '#rfhe-fmt [data-snippet]', function () {
            var idx = parseInt($(this).data('snippet'), 10);
            var snip = (rfheData.snippets || [])[idx];
            if (snip) taInsertSnippet(snip.code);
        });
    }

    // ── Keyboard shortcuts ─────────────────────────────────────────────────────

    // Prevent browser Ctrl+S (Save Page) at all times when editor is active or textarea focused.
    $(document).on('keydown.rfhe-save', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            if (isEditing) doSave();
        }
    });

    $(document).on('keydown.rfhe', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'e' && !isEditing) {
            e.preventDefault();
            $editBtn.trigger('click');
            return;
        }
        if (!isEditing) return;
        if (e.key === 'Escape') { doCancel(); }
        if ((e.ctrlKey || e.metaKey) && e.key === 'b') { e.preventDefault(); taInsertAround('<strong>', '</strong>'); }
        if ((e.ctrlKey || e.metaKey) && e.key === 'i') { e.preventDefault(); taInsertAround('<em>', '</em>'); }
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); taInsertLink(); }
    });

    // ── Save ───────────────────────────────────────────────────────────────────

    $saveBtn.on('click', doSave);

    function doSave() {
        var ta = getTA();
        if (!ta) return;
        setStatus('Saving...', 'info');
        $saveBtn.prop('disabled', true);
        rfhelog('Save — content length:', ta.value.length);
        $.post(rfheData.ajax_url, {
            action:  'rfhe_save_post',
            post_id: rfheData.post_id,
            nonce:   rfheData.nonce,
            content: ta.value,
        }, function (res) {
            $saveBtn.prop('disabled', false);
            if (!res.success) { setStatus('✗ ' + (res.data || 'Error'), 'error'); return; }
            isDirty = false;
            setStatus('✓ Saved', 'ok');
            rfhelog('Save — OK');
            exitEditMode(res.data.rendered);
        }).fail(function () {
            $saveBtn.prop('disabled', false);
            setStatus('✗ Network error', 'error');
        });
    }

    // ── Cancel ─────────────────────────────────────────────────────────────────

    $cancelBtn.on('click', doCancel);

    function doCancel() {
        if (isDirty && !confirm('Discard unsaved changes?')) return;
        exitEditMode(originalHTML);
        setStatus('', '');
    }

    // ── Exit ───────────────────────────────────────────────────────────────────

    function exitEditMode(html) {
        if ($target) {
            $target.off('.rfhe');
            $target.removeClass('rfhe-editing').html(html);
            $target = null;
        }
        isDirty = false;
        isEditing = false;
        hideEditActions();
        $bar.addClass('rfhe-bar-preview').removeClass('rfhe-bar-editing');
    }

    // ── UI helpers ─────────────────────────────────────────────────────────────

    function showEditActions() { $editBtn.hide(); $editActions.show(); $pickBtn.hide(); }
    function hideEditActions() { $editBtn.show(); $editActions.hide(); $pickBtn.show(); }
    function setStatus(msg, type) { $status.text(msg).removeClass('ok warn error info').addClass(type); }

    function escHtml(s) {
        return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function escAttr(s) {
        return String(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    $(window).on('beforeunload', function () {
        if (isDirty) return 'You have unsaved changes!';
    });

});
