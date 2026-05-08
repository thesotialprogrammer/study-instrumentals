from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from ytmusicapi import YTMusic
import yt_dlp

app = FastAPI(title="Study Instrumentals")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

ytmusic = YTMusic()


class SearchRequest(BaseModel):
    query: str


@app.get("/")
def root():
    return {"status": "ok", "service": "study-instrumentals"}


@app.post("/api/search")
def search_instrumental(req: SearchRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Empty query")

    try:
        results = ytmusic.search(
            f"{req.query} instrumental", filter="songs", limit=8
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {e}")

    return {
        "results": [
            {
                "videoId": r["videoId"],
                "title": r["title"],
                "artist": r["artists"][0]["name"] if r.get("artists") else "Unknown",
                "duration": r.get("duration", "?"),
                "thumbnail": r["thumbnails"][-1]["url"]
                if r.get("thumbnails")
                else None,
            }
            for r in results
            if r.get("videoId")
        ]
    }


@app.get("/api/stream-url/{video_id}")
def get_stream_url(video_id: str):
    url = f"https://music.youtube.com/watch?v={video_id}"
    ydl_opts = {
        "format": "bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio",
        "quiet": True,
        "no_warnings": True,
    }
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            return {
                "stream_url": info["url"],
                "title": info.get("title"),
                "duration": info.get("duration"),
            }
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Stream extraction failed: {e}"
        )


