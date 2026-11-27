QUnit.module('WebGL UI Logic', function(hooks) {
    const originals = {};

    /**
     * Builds a fake WebGL 1 context. Constants resolve to their own names, so
     * getParameter(gl.VERSION) looks up "VERSION" in the values map.
     * Created without a prototype so it is never mistaken for a WebGL2 context.
     */
    function createMockGl() {
        const values = {
            VERSION: 'WebGL 1.0 (Mock)',
            SHADING_LANGUAGE_VERSION: 'WebGL GLSL ES 1.0 (Mock)',
            VENDOR: 'Mock Vendor',
            RENDERER: 'Mock Renderer',
            MAX_VERTEX_ATTRIBS: 16,
            ALIASED_LINE_WIDTH_RANGE: new Float32Array([1, 7]),
            RED_BITS: 8,
            GREEN_BITS: 8,
            BLUE_BITS: 8,
            ALPHA_BITS: 8,
            DEPTH_BITS: 24,
            STENCIL_BITS: 8,
            MAX_VIEWPORT_DIMS: new Int32Array([16384, 16384]),
            MAX_TEXTURE_SIZE: 4096,
            UNMASKED_VENDOR_WEBGL: 'Mock Unmasked Vendor',
            UNMASKED_RENDERER_WEBGL: 'Mock Unmasked Renderer',
            MAX_TEXTURE_MAX_ANISOTROPY_EXT: 16,
            MAX_DRAW_BUFFERS_WEBGL: 8
        };
        const extensions = {
            WEBGL_debug_renderer_info: {
                UNMASKED_VENDOR_WEBGL: 'UNMASKED_VENDOR_WEBGL',
                UNMASKED_RENDERER_WEBGL: 'UNMASKED_RENDERER_WEBGL'
            },
            EXT_texture_filter_anisotropic: { MAX_TEXTURE_MAX_ANISOTROPY_EXT: 'MAX_TEXTURE_MAX_ANISOTROPY_EXT' },
            WEBGL_draw_buffers: { MAX_DRAW_BUFFERS_WEBGL: 'MAX_DRAW_BUFFERS_WEBGL' },
            WEBGL_lose_context: { loseContext: () => { gl.contextLost = true; } }
        };

        const gl = Object.create(null);
        Object.keys(values).forEach((key) => { gl[key] = key; });
        gl.contextLost = false;
        gl.getParameter = (name) => (name in values ? values[name] : null);
        gl.getExtension = (name) => extensions[name] || null;
        gl.getSupportedExtensions = () => ['OES_texture_float', 'WEBGL_debug_renderer_info', 'WEBGL_lose_context'];
        gl.getContextAttributes = () => ({ antialias: true });
        gl.getShaderPrecisionFormat = () => ({ rangeMin: 127, rangeMax: 127, precision: 23 });
        return gl;
    }

    /** Minimal copy of the index.html elements that webgl.js writes to. */
    function buildFixture() {
        document.getElementById('qunit-fixture').innerHTML = `
            <table>
                <tr><td id="webgl1-status"></td></tr>
                <tr><td id="webgl2-status"></td></tr>
            </table>
            <table id="webgl-table" class="script">
                <tbody>
                    <tr><td id="f_name"></td></tr>
                    <tr><td id="f0"></td></tr>
                    <tr><td id="f3"></td></tr>
                    <tr><td id="f4"></td></tr>
                    <tr><td id="f5"></td></tr>
                    <tr><td id="f8"></td></tr>
                    <tr><td id="f12"></td></tr>
                    <tr><td id="f15"></td></tr>
                    <tr><td id="f16"></td></tr>
                    <tr><td id="u_vendor"></td></tr>
                    <tr><td id="u_renderer"></td></tr>
                    <tr><td id="f_alias"></td></tr>
                    <tr><td id="f_angle"></td></tr>
                    <tr><td id="f_caveat"></td></tr>
                    <tr><td id="f_anisotropy"></td></tr>
                    <tr><td id="f_float_int"></td></tr>
                    <tr><td id="f_vertext"></td></tr>
                    <tr><td id="f_fragment"></td></tr>
                </tbody>
                <tbody id="w1-section" class="w1 n"><tr><td id="f_max_draw_buffers"></td></tr></tbody>
                <tbody id="w2-section" class="w2"><tr><td id="f19"></td></tr></tbody>
                <tbody id="f_ext"></tbody>
            </table>`;
    }

    /** webgl.js renders once when it is loaded, so each test loads it afresh. */
    function loadWebglScript() {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = '../js/webgl.js';
            script.onload = () => { script.remove(); resolve(); };
            script.onerror = () => { script.remove(); reject(new Error('Failed to load js/webgl.js')); };
            document.head.appendChild(script);
        });
    }

    const text = (id) => document.getElementById(id).textContent;

    hooks.beforeEach(function() {
        originals.detect = Fingerprint.prototype.detect;
        originals.getMajorPerformanceCaveat = Fingerprint.prototype.getMajorPerformanceCaveat;
        Fingerprint.prototype.getMajorPerformanceCaveat = () => 'False';
        buildFixture();
    });

    hooks.afterEach(function() {
        Fingerprint.prototype.detect = originals.detect;
        Fingerprint.prototype.getMajorPerformanceCaveat = originals.getMajorPerformanceCaveat;
    });

    QUnit.test('Render WebGL Table (Mock)', async function(assert) {
        const gl = createMockGl();
        Fingerprint.prototype.detect = () => ({ name: ['webgl', 'experimental-webgl'], gl });

        await loadWebglScript();

        // Implementation list: current one highlighted, the other offered as a switch
        assert.equal(document.querySelector('#f_name strong').textContent, 'webgl', 'Current implementation highlighted');
        assert.ok(document.getElementById('switch-experimental-webgl'), 'Switch link rendered for the other implementation');

        // Parameters land in the cells matching their position in paramOrder
        assert.equal(text('f0'), 'WebGL 1.0 (Mock)', 'VERSION rendered in #f0');
        assert.equal(text('f3'), 'Mock Renderer', 'RENDERER rendered in #f3');
        assert.equal(text('f4'), '16', 'Numeric parameter rendered in #f4');
        assert.equal(text('f8'), '[1, 7]', 'Pair parameter expanded in #f8');
        assert.equal(text('f12'), '[8, 8, 8, 8]', 'Grouped colour bits rendered in #f12');
        assert.equal(text('f15'), '[16384, 16384]', 'MAX_VIEWPORT_DIMS rendered in #f15');
        assert.equal(text('f16'), '4096', 'MAX_TEXTURE_SIZE rendered in #f16');
        assert.equal(text('f5'), 'n/a', 'Parameter the context does not report falls back to n/a');

        // Derived values
        assert.equal(text('u_vendor'), '! Mock Unmasked Vendor', 'Unmasked vendor rendered');
        assert.equal(text('u_renderer'), '! Mock Unmasked Renderer', 'Unmasked renderer rendered');
        assert.equal(text('f_alias'), 'True', 'Antialiasing rendered');
        assert.equal(text('f_angle'), 'False', 'ANGLE rendered');
        assert.equal(text('f_caveat'), 'False', 'Major performance caveat rendered');
        assert.equal(text('f_anisotropy'), '16', 'Anisotropy rendered');
        assert.equal(text('f_max_draw_buffers'), '8', 'Max draw buffers rendered for WebGL 1');
        assert.equal(text('f_float_int'), 'highp/highp', 'Float/int precision rendered');
        assert.ok(text('f_vertext').includes('(23)'), 'Vertex shader precision rendered');
        assert.ok(text('f_fragment').includes('(23)'), 'Fragment shader precision rendered');

        // Extensions: regular ones first, privileged ones under their own heading
        const extNames = Array.from(document.querySelectorAll('#f_ext .ext-link')).map((el) => el.textContent);
        assert.deepEqual(
            extNames,
            ['OES_texture_float', 'WEBGL_lose_context', 'WEBGL_debug_renderer_info'],
            'Extensions listed with privileged ones last'
        );
        const extCell = document.querySelector('#f_ext .ext-link');
        extCell.dispatchEvent(new MouseEvent('mouseover'));
        assert.ok(
            extCell.querySelector('a').href.endsWith('/registry/webgl/extensions/OES_texture_float'),
            'Hovering an extension turns it into a specification link'
        );

        // WebGL 1 rows shown, WebGL 2 rows hidden
        const w1 = document.getElementById('w1-section');
        const w2 = document.getElementById('w2-section');
        assert.notOk(w1.classList.contains('n'), 'WebGL 1 section shown');
        assert.ok(w1.classList.contains('w1only'), 'WebGL 1 section marked w1only');
        assert.ok(w2.classList.contains('n'), 'WebGL 2 section hidden');

        // Status rows and cleanup
        assert.ok(text('webgl1-status').endsWith('True'), 'WebGL 1 reported as supported');
        if (window.WebGL2RenderingContext) {
            assert.ok(text('webgl2-status').includes('disabled'), 'WebGL 2 reported as disabled when no webgl2 context exists');
        } else {
            assert.ok(text('webgl2-status').endsWith('False'), 'WebGL 2 reported as unsupported');
        }
        assert.notOk(document.getElementById('webgl-table').classList.contains('opac'), 'Table not dimmed');
        assert.ok(gl.contextLost, 'Context released after rendering');
    });

    QUnit.test('Render WebGL Table without a context (Mock)', async function(assert) {
        Fingerprint.prototype.detect = () => false;

        await loadWebglScript();

        const table = document.getElementById('webgl-table');
        assert.ok(table.classList.contains('opac'), 'Table dimmed');
        assert.notOk(table.classList.contains('script'), 'Script class removed');
        assert.equal(text('f0'), '', 'No parameters rendered');
        if (window.WebGLRenderingContext) {
            assert.ok(text('webgl1-status').includes('disabled'), 'WebGL 1 reported as disabled');
        } else {
            assert.ok(text('webgl1-status').endsWith('False'), 'WebGL 1 reported as unsupported');
        }
    });

    QUnit.test('Fingerprint instance check', function(assert) {
        // Fingerprint is a global, let's verify it is initialized correctly
        const fp = new Fingerprint();
        assert.ok(fp instanceof Fingerprint, 'Fingerprint instance available');
        assert.equal(typeof fp.detect, 'function', 'fp.detect is a function');
    });
});
