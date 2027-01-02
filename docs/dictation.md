# Dictate a message

The microphone button beside **Send** writes down what you say. You can correct the text before you send it. It works in the browser, the desktop apps and the phone apps, in 75 languages.

Your computer recognizes the speech itself, with [tinyasr](https://github.com/dkaraush/tinyasr). The recording is not sent to Google, DeepSeek or anybody else, and is not kept. From a phone, it goes to the gemseek on your own computer.

## Set it up

1. Click the microphone button, then **Go to setup**.
2. Choose your language under **Recognition language**. **Detect automatically** listens for English and for the language that your computer is set to, and tells the two apart.
3. Click **Download and prepare**. This gets about 40 MB for each language from [Hugging Face](https://huggingface.co/TelegramMessenger/TinyASR), and works without a connection afterwards.

One recording can be two minutes long. gemseek keeps the files in `~/.gemseek/dictation`, and the recognizer leaves memory five minutes after the last recording.

To change the language later, open **Plugins**, then **Voice input**. To remove the button, click **Disable** there.

That page comes from DeepSeek Harness, and its description still mentions DeepSeek's cloud recognition and a model called SenseVoice. gemseek turns both off: the first sends recordings to DeepSeek, and the second is not under an open license. Where the page says "the machine running DSH", it means the computer that runs gemseek.
