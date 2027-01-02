# Use gemseek from a phone

The phone apps show the gemseek app that runs on your own computer. The agents, files and keys stay there. Phones cannot run them: iOS does not let an app start shells or other programs.

## 1. Give your computer an address that the phone can reach

The apps connect over HTTPS only, because a sign-in over plain HTTP can be read by others on the network. The simplest way is a private network such as [Tailscale](https://tailscale.com/kb/1242/tailscale-serve) on both devices:

```sh
gemseek web --port 3000 \
  --public-url https://<computer>.<tailnet>.ts.net \
  --trusted-host <computer>.<tailnet>.ts.net
tailscale serve --bg 3000
```

Any reverse proxy with a certificate that the phone trusts also works. You can also give gemseek a certificate with `--host`, `--tls-cert` and `--tls-key`.

Do not put gemseek on the open internet. Whoever signs in can run commands on your computer.

## 2. Connect

1. Open the phone app and enter the address, for example `https://<computer>.<tailnet>.ts.net`.
2. Tap **Request to pair**. The phone shows a code.
3. In gemseek on your computer, open **Settings**, then **Remote connection**. Check that the code is the same, and approve it.

You can also [dictate](dictation.md) from the phone. It asks for the microphone the first time, and your computer does the recognition.

To disconnect a phone, remove it under **Settings**, **Remote connection**, **Device management**.
