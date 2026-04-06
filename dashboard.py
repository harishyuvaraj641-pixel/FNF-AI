from flask import Flask, render_template, send_file, redirect, request
import subprocess
import os
import sys
import time
import socket

app = Flask(__name__)

# Global process handle for the Deepfake Detector server
deepfake_process = None
DEEPFAKE_PORT = 7860
DEEPFAKE_HOST = '127.0.0.1'
DEEPFAKE_LOG = os.path.join('deepfake_project', 'deepfake.log')


def is_port_open(host: str, port: int, timeout: float = 0.5) -> bool:
    """Check whether the given port is accepting connections."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(timeout)
        try:
            sock.connect((host, port))
            return True
        except Exception:
            return False


def ensure_deepfake_running():
    """Start the Deepfake Detector server if not already running."""
    global deepfake_process

    # If process exists but port isn't open, restart it
    if deepfake_process is not None:
        if deepfake_process.poll() is None and is_port_open(DEEPFAKE_HOST, DEEPFAKE_PORT):
            return
        try:
            deepfake_process.terminate()
        except Exception:
            pass
        deepfake_process = None

    # Launch the deepfake UI using the same Python interpreter
    deepfake_script = os.path.join('deepfake_project', 'ui.py')
    cmd = [sys.executable, deepfake_script]

    try:
        log_file = open(DEEPFAKE_LOG, 'a', encoding='utf-8', errors='ignore')
        creationflags = 0
        if os.name == 'nt':
            creationflags = subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.CREATE_NO_WINDOW

        deepfake_process = subprocess.Popen(
            cmd,
            stdout=log_file,
            stderr=log_file,
            creationflags=creationflags,
        )
        print(f"Launched Deepfake Detector (pid={deepfake_process.pid}). Logs: {DEEPFAKE_LOG}")
    except Exception as e:
        print(f"Failed to start Deepfake Detector: {e}")
        deepfake_process = None
        return

    # Wait for the server to bind to the port
    start = time.time()
    while time.time() - start < 15:
        if is_port_open(DEEPFAKE_HOST, DEEPFAKE_PORT):
            return
        time.sleep(0.25)


@app.route('/')
def dashboard():
    return render_template('dashboard.html')


@app.route('/fake-news')
def fake_news():
    with open(os.path.join('fake news', 'index.html'), 'r', encoding='utf-8') as f:
        html = f.read()

    html = html.replace('href="style.css"', 'href="/static_fake_news/style.css"')
    html = html.replace('src="script.js"', 'src="/static_fake_news/script.js"')
    return html, 200, {'Content-Type': 'text/html; charset=utf-8'}


@app.route('/static_fake_news/<path:filename>')
def static_fake_news(filename):
    return send_file(os.path.join('fake news', filename))


@app.route('/fake-url')
def fake_url():
    # Serve the scanner HTML while rewriting asset paths to Flask static routes
    with open(os.path.join('fake url', 'fnf-ai', 'scanner.html'), 'r', encoding='utf-8') as f:
        html = f.read()

    html = html.replace('href="cyber-style.css"', 'href="/static_fake_url/cyber-style.css"')
    html = html.replace('src="threat-engine.js"', 'src="/static_fake_url/threat-engine.js"')
    return html, 200, {'Content-Type': 'text/html; charset=utf-8'}


@app.route('/static_fake_url/<path:filename>')
def static_fake_url(filename):
    return send_file(os.path.join('fake url', 'fnf-ai', filename))


@app.route('/deepfake')
def deepfake():
    ensure_deepfake_running()

    if not is_port_open(DEEPFAKE_HOST, DEEPFAKE_PORT):
        return (
            "<h1>Deepfake Detector failed to start</h1>"
            "<p>Check <code>deepfake_project/deepfake.log</code> for details, then reload this page.</p>"
            "<p><a href='/'>Return to dashboard</a></p>",
            500,
            {'Content-Type': 'text/html; charset=utf-8'},
        )

    return redirect(f'http://{DEEPFAKE_HOST}:{DEEPFAKE_PORT}')


@app.route('/shutdown', methods=['POST'])
def shutdown():
    global deepfake_process
    if deepfake_process and deepfake_process.poll() is None:
        deepfake_process.terminate()

    func = request.environ.get('werkzeug.server.shutdown')
    if func is None:
        raise RuntimeError('Not running with the Werkzeug Server')
    func()
    return 'Server shutting down...'


if __name__ == '__main__':
    print("FNF AI Dashboard starting on http://127.0.0.1:5000")
    print("Press Ctrl+C to shutdown")
    try:
        app.run(host='127.0.0.1', port=5000, debug=True)
    except KeyboardInterrupt:
        print("\nShutting down...")
