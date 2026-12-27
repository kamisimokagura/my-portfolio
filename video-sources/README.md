# Concept video sources

The `.html` files here are the animated mockups behind the concept
videos in `public/videos/`. Each is a self-contained page that runs a
timed animation of a fictional product UI (never real screens or data).

To re-record one:

```sh
cd video-sources
npm install playwright   # once, in a scratch dir or here
node record.mjs /abs/path/to/video-sources/vote.html vote 11
ffmpeg -i vote.webm -c:v libx264 -pix_fmt yuv420p -crf 23 -movflags +faststart ../public/videos/vote.mp4
ffmpeg -ss 6.5 -i ../public/videos/vote.mp4 -frames:v 1 ../public/videos/vote.jpg -q:v 3
```

Then rebuild and deploy.
