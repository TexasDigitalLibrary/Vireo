/**
 * Shifts the heading levels in an HTML string so its highest-ranking heading
 * becomes the given level, keeping the relative structure of the rest.
 *
 * Used on admin-entered HTML (e.g. workflow step instructions) whose heading
 * levels cannot fit every page it is shown on. A shifted heading gets the
 * Bootstrap class of its original level (e.g. <h2 class="h4">), so it looks the
 * same; only the level announced to assistive technology changes. The stored
 * value is never modified.
 *
 * Usage: ng-bind-html="step.instructions | relativeHeadings:2"
 */
vireo.filter('relativeHeadings', function () {
    var HEADINGS = 'h1,h2,h3,h4,h5,h6';
    var SIZE_CLASS = /(^|\s)h[1-6](\s|$)/;
    var MAX_CACHE = 50;
    var cache = {};
    var cacheSize = 0;

    var shift = function (html, topLevel) {
        // Parse in an inert document so nothing in the HTML loads or runs.
        var doc = document.implementation.createHTMLDocument('');
        doc.body.innerHTML = html;

        var headings = doc.body.querySelectorAll(HEADINGS);
        if (headings.length === 0) {
            return html;
        }

        var levelOf = function (el) {
            return parseInt(el.tagName.charAt(1), 10);
        };

        var minLevel = 6;
        angular.forEach(headings, function (el) {
            minLevel = Math.min(minLevel, levelOf(el));
        });

        var offset = topLevel - minLevel;
        if (offset === 0) {
            return html;
        }

        angular.forEach(headings, function (el) {
            var level = levelOf(el);
            var newLevel = Math.min(6, Math.max(1, level + offset));
            var replacement = doc.createElement('h' + newLevel);

            angular.forEach(el.attributes, function (attr) {
                replacement.setAttribute(attr.name, attr.value);
            });
            if (!SIZE_CLASS.test(el.getAttribute('class') || '')) {
                replacement.className = ((el.getAttribute('class') || '') + ' h' + level).trim();
            }
            while (el.firstChild) {
                replacement.appendChild(el.firstChild);
            }
            el.parentNode.replaceChild(replacement, el);
        });

        return doc.body.innerHTML;
    };

    return function (html, topLevel) {
        var level = parseInt(topLevel, 10);
        if (typeof html !== 'string' || !/<h[1-6][\s>]/i.test(html) || isNaN(level) || level < 1 || level > 6) {
            return html;
        }
        // Filters in bindings run on every digest, often for several values on
        // one page; reuse earlier results instead of re-parsing.
        var key = level + '|' + html;
        if (!Object.prototype.hasOwnProperty.call(cache, key)) {
            if (cacheSize >= MAX_CACHE) {
                cache = {};
                cacheSize = 0;
            }
            cache[key] = shift(html, level);
            cacheSize++;
        }
        return cache[key];
    };
});
