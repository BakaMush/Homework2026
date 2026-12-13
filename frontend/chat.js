const nav = document.querySelector('nav')
const historyBox = document.querySelector('section')
const form = document.querySelector('form')
const input = document.querySelector('textarea')
const send = document.querySelector('.send')
const theme = document.querySelector('#theme')
const chats = []
let current

function appendMessage(role, text) {
  const article = document.createElement('article')
  article.className = role
  const label = document.createElement('small')
  const time = new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})
  label.textContent = (role === 'user' ? '你' : 'Orbit') + ' · ' + time
  const bubble = document.createElement('p')
  bubble.textContent = text
  article.append(label,bubble)
  current.messages.append(article)
  historyBox.scrollTop = historyBox.scrollHeight
}

function selectChat(chat) {
  if (current) current.draft = input.value
  current = chat
  for (const item of chats) item.tab.classList.toggle('active',item === chat)
  historyBox.replaceChildren(chat.messages)
  historyBox.scrollTop = historyBox.scrollHeight
  input.value = chat.draft
  updateInput()
}

function newChat() {
  const chat = {tab:document.createElement('button'),messages:document.createElement('div'),draft:''}
  chats.push(chat)
  chat.tab.textContent = '对话 ' + chats.length
  chat.tab.onclick = () => selectChat(chat)
  nav.append(chat.tab)
  nav.scrollLeft = nav.scrollWidth
  selectChat(chat)
  appendMessage('assistant','你好，我是 Orbit。今天想聊点什么？')
}

function updateInput() {
  send.disabled = !input.value.trim()
  input.style.height = 'auto'
  input.style.height = input.scrollHeight + 'px'
}
input.oninput = updateInput
input.onkeydown = e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    form.requestSubmit()
  }
}
form.onsubmit = e => {
  e.preventDefault()
  const text = input.value.trim()
  if (!text) return
  appendMessage('user',text)
  // 后续在这里通过 WebSocket 发送消息
  input.value = ''
  updateInput()
  input.focus()
}
theme.onclick = () => {
  theme.textContent = document.body.classList.toggle('dark') ? '☀' : '☾'
}
document.querySelector('#add').onclick = newChat
newChat()
