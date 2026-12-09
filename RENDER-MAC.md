# Render di Mac (Apple Silicon)
Butuh: Node 20+ (nodejs.org), ffmpeg (`brew install ffmpeg`), Google Chrome.

```
cd cashless-santri-video
npm install
mkdir -p out/cashless
npx remotion render src/index.ts CashlessShort out/cashless/video.mp4 --codec h264 --crf 22 --gl angle --browser-executable "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
ffmpeg -y -i out/cashless/video.mp4 -i audio/cashless/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out/cashless/final.mp4
```
Hasil: out/cashless/final.mp4
