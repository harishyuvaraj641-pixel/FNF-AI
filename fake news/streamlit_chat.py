import streamlit as st
import requests

st.set_page_config(page_title='Fake News Offline Chat', page_icon='🤖', layout='wide')

st.title('FNF AI Offline Chat (Streamlit)')
st.markdown('''
Use this widget to talk to your local LM Studio / Deepseek model.

Server API: `http://127.0.0.1:1234`
''')

API_BASE = 'http://127.0.0.1:1234'
OPENAI_URL = f'{API_BASE}/v1/chat/completions'
LEGACY_URL = f'{API_BASE}/api/v1/chat'
MODELS_URL = f'{API_BASE}/v1/models'
DEFAULT_MODEL = 'deepseek/deepseek-r1-0528-qwen3-8b'

# session
if 'messages' not in st.session_state:
    st.session_state.messages = [{'role': 'assistant', 'content': 'Offline AI ready. Ask about fake news analysis.'}]
if 'status' not in st.session_state:
    st.session_state.status = 'unknown'
if 'model' not in st.session_state:
    st.session_state.model = DEFAULT_MODEL

col1, col2 = st.columns([3, 1])
with col2:
    st.metric('API Status', st.session_state.status)
    st.write('Model:')
    st.write(st.session_state.model)


def check_models():
    try:
        r = requests.get(MODELS_URL, timeout=5)
        r.raise_for_status()
        data = r.json()
        if 'data' in data and len(data['data']) > 0:
            first = data['data'][0]
            st.session_state.model = first.get('id', st.session_state.model)
            st.session_state.status = 'online'
            return True
    except Exception as e:
        st.session_state.status = 'offline'
        st.error('Error checking model API: ' + str(e))
    return False

if st.button('Check LM Studio'):
    check_models()

if st.session_state.status == 'unknown':
    check_models()


for msg in st.session_state.messages:
    if msg['role'] == 'user':
        st.markdown(f"**You:** {msg['content']}")
    else:
        st.markdown(f"**Bot:** {msg['content']}")

prompt = st.text_input('Ask the model about fake news detection, validation, or phrasing.' )

if st.button('Send') and prompt:
    st.session_state.messages.append({'role': 'user', 'content': prompt})

    payload = {
        'model': st.session_state.model,
        'messages': [
            {'role': 'system', 'content': 'You are an assistant that always responds in English only, in a helpful and concise style. Keep answers short and focused (<= 200 words).'},
            {'role': 'user', 'content': prompt},
        ],
        'max_tokens': 300,
        'temperature': 0.2,
        'top_p': 0.95,
        'frequency_penalty': 0,
        'presence_penalty': 0,
    }

    def call_openai():
        r = requests.post(OPENAI_URL, json=payload, timeout=120)
        r.raise_for_status()
        data = r.json()
        answer = data.get('choices', [{}])[0].get('message', {}).get('content')
        return answer

    def call_legacy():
        r = requests.post(LEGACY_URL, json={'model': st.session_state.model, 'input': prompt}, timeout=120)
        r.raise_for_status()
        data = r.json()
        return data.get('response') or data.get('output')

    answer = None
    try:
        answer = call_openai()
        st.session_state.status = 'online'
    except Exception as e:
        st.warning('OpenAI-style endpoint failed, trying legacy via /api/v1/chat')
        try:
            answer = call_legacy()
            st.session_state.status = 'online'
        except Exception as e2:
            st.session_state.status = 'offline'
            st.error('Both endpoints failed')
            st.error(str(e2))

    if answer:
        st.session_state.messages.append({'role': 'assistant', 'content': answer})
        # rerun can be st.rerun() in newer streamlit versions; fallback for older APIs
        if hasattr(st, 'rerun'):
            st.rerun()
        elif hasattr(st, 'experimental_rerun'):
            st.experimental_rerun()
        else:
            pass  # no rerun available

