import os
import requests
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

app = FastAPI()

# Allow your local HTML/GitHub Pages frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

NASA_ADS_TOKEN = os.getenv("NASA_ADS_TOKEN")
NEBIUS_API_KEY = os.getenv("NEBIUS_API_KEY")

class QueryRequest(BaseModel):
    question: str
    object_name: str = ""  # Optional e.g., "M31", "Sirius", "NGC 1275"

def fetch_nasa_ads(query: str):
    """Searches arXiv, Nature, IOP (ApJ/AJ), MNRAS, and OUP via NASA ADS."""
    if not NASA_ADS_TOKEN:
        return []
    url = "https://scixplorer.org" + "/v1/search/query"
    headers = {"Authorization": f"Bearer {NASA_ADS_TOKEN}"}
    # Filter to your requested journals & preprints
    filtered_q = f"({query}) AND bibstem:(arXiv OR Natur OR ApJ OR AJ OR MNRAS)"
    params = {
        "q": filtered_q,
        "fl": "title,author,year,pub,bibcode,abstract",
        "rows": 10,
        "sort": "score desc"
    }
    res = requests.get(url, headers=headers, params=params, timeout=10)
    if res.status_code == 200:
        return res.json().get("response", {}).get("docs", [])
    return []

def fetch_simbad_and_ned(obj_name: str):
    """Fetches basic object data from SIMBAD TAP & NED."""
    data = {}
    if not obj_name:
        return data
    # 1. SIMBAD TAP query
    try:
        tap_url = "https://" + "simbad.cfa." + "harvard.edu" + "/simbad/sim-tap/sync"
        adql = f"SELECT main_id, ra, dec, otype_txt FROM basic JOIN ident ON oid = oidref WHERE id = '{obj_name}'"
        r = requests.get(tap_url, params={"request": "doQuery", "lang": "adql", "format": "json", "query": adql}, timeout=8)
        if r.status_code == 200:
            rows = r.json().get("data", [])
            if rows:
                data["SIMBAD"] = rows[0]
    except Exception:
        pass

    # 2. NASA/IPAC NED ObjectLookup
    try:
        ned_url = "https://ned.ipac.caltech.edu" + f"/srs/ObjectLookup?name={obj_name}&of=json"
        r = requests.get(ned_url, timeout=8)
        if r.status_code == 200:
            data["NED"] = r.json()
    except Exception:
        pass
    return data

@app.post("/api/ask")
def ask_explore_space(req: QueryRequest):
    papers = fetch_nasa_ads(req.question)
    catalog_data = fetch_simbad_and_ned(req.object_name)

    # Check if user asked about magnitude to trigger the Three.js 10-parsec lab
    q_lower = req.question.lower()
    lab_trigger = "MAGNITUDE_LAB" if ("magnitude" in q_lower or "parsec" in q_lower) else "NONE"

    # If Nebius API key is added, generate full AI synthesis
    if NEBIUS_API_KEY:
        client = OpenAI(
            base_url = "https://nebius.com" + "/v1/",
            api_key=NEBIUS_API_KEY
        )
        context = f"Catalog Data: {catalog_data}\nPapers: {papers}"
        completion = client.chat.completions.create(
            model="meta-llama/Llama-3.3-70B-Instruct",
            messages=[
                {"role": "system", "content": "You are Explore Space AI, an astrophysics tutor. Explain concepts clearly using the provided verified NASA ADS papers, SIMBAD, and NED data. Always cite the paper titles/years."},
                {"role": "user", "content": f"Context:\n{context}\n\nStudent Question: {req.question}"}
            ]
        )
        answer = completion.choices[0].message.content
    else:
        # Fallback mode while waiting for Nebius credits!
        answer = f"✅ Connected to NASA ADS! Found {len(papers)} peer-reviewed papers for '{req.question}'. (Add NEBIUS_API_KEY in .env to enable full AI explanations.)"

    return {
        "answer": answer,
        "papers": papers,
        "catalog_data": catalog_data,
        "threejs_lab": lab_trigger
    }
