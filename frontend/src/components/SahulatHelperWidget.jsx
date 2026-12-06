import { useState } from 'react'
import { Bot, Send, X, Sparkles, Loader2 } from 'lucide-react'
import api from '../services/api'

const QUICK_PROMPTS = [
  'What is the cancellation policy?',
  'Check my booking status',
  'How do refunds work?',
  'Recommend an AC repair service',
]

const SahulatHelperWidget = () => {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [modeLabel, setModeLabel] = useState('Grounded Help')
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Assalam-o-Alaikum! I am Sahulat Helper. Ask me about services, PKR pricing, cancellation/refund policies, or your booking status.',
    },
  ])

  const sendMessage = async (textToSend) => {
    const query = (textToSend ?? input).trim()
    if (!query || loading) return

    setMessages((prev) => [...prev, { sender: 'user', text: query }])
    if (!textToSend) setInput('')
    setLoading(true)

    try {
      const { data } = await api.post('/assistant/chat', { message: query })
      setModeLabel(data.mode === 'gemini' ? 'Gemini AI + Policies' : 'Grounded FAQ Assistant')
      setMessages((prev) => [...prev, { sender: 'bot', text: data.reply }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text:
            err.response?.data?.message ||
            'Please log in to use Sahulat Helper with your booking history.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 no-print">
      {open && (
        <div className="mb-3 flex h-[460px] w-[340px] sm:w-[380px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-emerald-800 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold leading-tight">Sahulat Helper</h4>
                <p className="text-[11px] text-emerald-100">{modeLabel}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-emerald-100 hover:bg-emerald-700 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    m.sender === 'user'
                      ? 'bg-emerald-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
                Thinking...
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-white px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about services, refunds, bookings..."
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-800"
      >
        <Sparkles className="h-4 w-4" />
        <span>Sahulat Helper</span>
      </button>
    </div>
  )
}

export default SahulatHelperWidget
