const socket = new WebSocket("ws://localhost:8765")
const nav = document.querySelector('nav')
const historyBox = document.querySelector('section')
const form = document.querySelector('form')
const input = document.querySelector('textarea')
const send = document.querySelector('.send')
const theme = document.querySelector('#theme')
const chats = []
const MAX_CHATS = 5
const addButton = document.querySelector('#add')
let nextId = 0
let current

function nearBottom() {
  return historyBox.scrollHeight - historyBox.clientHeight - historyBox.scrollTop <= 12
}

// 输入框没有可滚动内容时，让滚轮控制聊天记录。
input.addEventListener('wheel', event => {
  if (event.ctrlKey || input.scrollHeight > input.clientHeight || !event.deltaY) return
  event.preventDefault()
  const unit = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? historyBox.clientHeight : 1
  historyBox.scrollTop += event.deltaY * unit
}, {passive:false})

function appendMessage(role, text, chat = current) {
  const article = document.createElement('article')
  article.className = role
  const label = document.createElement('small')
  const time = new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})
  label.textContent = (role === 'user' ? '你' : 'BiBi') + ' · ' + time
  const bubble = document.createElement('p')
  bubble.textContent = text
  article.append(label,bubble)
  chat.messages.append(article)
  return bubble
}

function selectChat(chat) {
  if (current) current.draft = input.value
  current = chat
  for (const item of chats) item.tab.classList.toggle('active',item === chat)
  historyBox.replaceChildren(chat.messages)
  if (chat === current) historyBox.scrollTop = historyBox.scrollHeight
  input.value = chat.draft
  updateInput()
}

function updateTabNumbers() {
  chats.forEach((chat, index) => {
    chat.tab.textContent = '对话 ' + (index + 1)
    chat.close.title = '删除' + chat.tab.textContent
    chat.close.setAttribute('aria-label', chat.close.title)
  })
}

function deleteChat(chat) {
  const index = chats.indexOf(chat)
  if (index < 0 || chats.length === 1) return
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({type:'delete', chatId:chat.id}))
  }
  chats.splice(index, 1)
  updateTabNumbers()
  addButton.disabled = false
  chat.tab.parentElement.remove()
  if (chat === current) selectChat(chats[index] || chats[index - 1])
}

function newChat() {
  if (chats.length >= MAX_CHATS) return
  const chat = {tab:document.createElement('button'),messages:document.createElement('div'),draft:''}
  chat.id = nextId++
  chat.requestId = 0
  chat.bubble = null
  chats.push(chat)
  addButton.disabled = chats.length >= MAX_CHATS
  const open = () => {
    if (chats.includes(chat)) socket.send(JSON.stringify({type:'open', chatId:chat.id, id:0}))
  }
  if (socket.readyState === WebSocket.OPEN) open()
  else socket.addEventListener('open', open, {once:true})
  chat.tab.onclick = () => selectChat(chat)
  const group = document.createElement('div')
  group.className = 'chat-tab'
  const close = document.createElement('button')
  close.className = 'close'
  close.textContent = '×'
  chat.close = close
  updateTabNumbers()
  close.onclick = () => deleteChat(chat)
  group.append(chat.tab, close)
  nav.append(group)
  nav.scrollLeft = nav.scrollWidth
  selectChat(chat)
}

function updateInput() {
  send.disabled = !input.value.trim() || socket.readyState !== WebSocket.OPEN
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
  if (!text || socket.readyState !== WebSocket.OPEN) return
  appendMessage('user',text)
  if (current.waiting) current.bubble.parentElement.remove()
  current.bubble = appendMessage('assistant', 'AI 正在输入…')
  current.waiting = true
  current.requestId++
  socket.send(JSON.stringify({chatId:current.id, id:current.requestId, text}))
  input.value = ''
  updateInput()
  historyBox.scrollTop = historyBox.scrollHeight
  input.focus()
}
theme.onclick = () => {
  theme.textContent = document.body.classList.toggle('dark') ? '☀' : '☾'
}
addButton.onclick = newChat
newChat()
socket.onopen = updateInput
socket.onclose = () => {
  updateInput()
  for (const chat of chats) {
    if (chat.waiting) chat.bubble.textContent = '连接已断开'
    chat.waiting = false
  }
}
socket.onmessage = event => {
  const data = JSON.parse(event.data)
  const chat = chats.find(item => item.id === data.chatId)
  if (!chat || data.id !== chat.requestId) return
  const follow = chat === current && nearBottom()
  if (chat.waiting) {
    chat.bubble.textContent = ''
    chat.waiting = false
  }
  if (!chat.bubble || data.type === 'idle') {
    chat.bubble = appendMessage('assistant', '', chat)
  }
  chat.bubble.textContent += data.text
  if (follow) historyBox.scrollTop = historyBox.scrollHeight
}
