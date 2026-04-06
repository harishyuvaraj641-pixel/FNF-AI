import gradio as gr
import subprocess
import shutil
import os

def analyze(image):

    if image is None:
        return None, "Please upload an image"

    filename = os.path.basename(image)

    # Copy uploaded image to project folder
    shutil.copy(image, filename)

    process = subprocess.Popen(
        [r"C:\Users\karthikeyan.K\Music\fnf__ai\deepfake_project\venv\Scripts\python.exe", "analyser.py"],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        cwd=r"C:\Users\karthikeyan.K\Music\fnf__ai\deepfake_project"
    )

    output, error = process.communicate(input=filename + "\n")

    full_output = output + error

    if "Checking:" in full_output:
        clean_output = full_output.split("Checking:")[1]
        clean_output = "Checking:" + clean_output
    else:
        clean_output = full_output

    return image, clean_output


css = """
body {
    background-color: #d9efff;
    color: #003366;
}

.gradio-container {
    background-color: #d9efff;
}

/* Title text */
h1 {
    color: #00264d;
}

/* Subtitle text */
p {
    color: #004080;
}

/* Labels */
label {
    color: #003366;
    font-weight: bold;
}

/* Upload box */
input[type="file"] {
    background-color: #ffffff;
    border-radius: 10px;
    border: 2px solid #4da6ff;
    color: #003366;
}

/* Image preview card */
.gr-image {
    background-color: white;
    border-radius: 12px;
    border: 2px solid #4da6ff;
    padding: 10px;
}

/* Result textbox */
textarea {
    background-color: #ffffff;
    border-radius: 12px;
    border: 2px solid #4da6ff;
    color: #00264d;
    font-weight: 500;
}

/* Button style */
button {
    background-color: #3399ff;
    color: white;
    border-radius: 10px;
    border: none;
    font-weight: bold;
    font-size: 16px;
}

button:hover {
    background-color: #1f7ae0;
}
"""


with gr.Blocks(css=css) as demo:

    gr.Markdown("# 🛡️ FNF AI - Fake News Fighter")
    gr.Markdown("AI Deepfake Detection System")

    with gr.Row():
        img_input = gr.Image(type="filepath", label="Upload Image")
        preview = gr.Image(label="Preview")

    btn = gr.Button("Analyze Image")

    result = gr.Textbox(label="Prediction Result", lines=10)

    btn.click(analyze, inputs=img_input, outputs=[preview, result])

demo.launch()