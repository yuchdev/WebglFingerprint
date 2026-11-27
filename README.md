# WebGL Device Fingerprinting Report

WebGL Device Fingerprinting algorithm implementation in JavaScript. For usage just open `index.html` or start a web-server in the project directory.

## Project Structure

- `index.html`: Main application entry point.
- `js/Fingerprint.js`: Modern OOP implementation of the WebGL fingerprinting logic.
- `js/webgl.js`: Script to interact with the DOM and use `Fingerprint` class.
- `js/md5.js`: MD5 hashing library.
- `js/plugins.js`: Additional browser capability checks and utility functions.
- `css/style.css`: Project styling.
- `img/logo.png`: Project logo.
- `tests/index.html`: Unit tests using QUnit.
- `docs/fingerprinting.md`: Documentation of the fingerprinting algorithm.

## Setup and Usage

1. Clone or download the repository.
2. Open `index.html` in a modern web browser to view the WebGL report and fingerprint. 
3. To run tests, open `tests/index.html` in your browser.

## Features

- **Detection**: Automatically detects all supported WebGL versions (1.0 and 2.0).
- **Parameters**: Gathers over 50 different WebGL context parameters.
- **Image Hashing**: Generates a unique image-based fingerprint through GPU rendering.
- **Modern JS**: Rewritten using modern JavaScript (ES6+) and OOP principles.
- **Documentation**: Comprehensive documentation of the algorithm and code.


## Algorithm

The page produces two independent MD5 fingerprints of the browser's WebGL environment:

1. **Context fingerprint** — every available WebGL implementation is probed (`webgl2`, `webgl`, `experimental-webgl`, ...), and the first working context is queried for its version and vendor strings, GPU limits, shader precision, supported extensions, antialiasing, ANGLE usage, and the unmasked vendor/renderer when `WEBGL_debug_renderer_info` is exposed. The values are written into the report table, and the hash is taken over the table's rendered text.
2. **Image fingerprint** — a fixed gradient triangle is drawn with a small vertex/fragment shader pair on an offscreen 256x128 canvas, the pixels are read back with `readPixels`, and the raw RGBA data is hashed. Differences in GPUs, drivers, and rasterization show up as different pixels and therefore a different hash.

Together the two hashes identify the device's graphics stack from both what it reports and how it actually renders. See [docs/fingerprinting.md](docs/fingerprinting.md) for the full description.
