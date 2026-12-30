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

import math

class MagnitudeCompareRequest(BaseModel):
    observer: str = "Sun"
    objects: str = "Sirius, Rigel, Betelgeuse"

# Built-in fallback for famous stars in case SIMBAD parallax/flux is missing
KNOWN_STARS = {
    "sun": {"name": "Sun", "ra": 0.0, "dec": 0.0, "d_pc": 0.0000048, "m_earth": -26.74, "M": 4.83, "color": "#fde047"},
    "earth": {"name": "Earth / Sun", "ra": 0.0, "dec": 0.0, "d_pc": 0.0, "m_earth": -26.74, "M": 4.83, "color": "#38bdf8"},
    "sirius": {"name": "Sirius", "ra": 101.287, "dec": -16.716, "d_pc": 2.64, "m_earth": -1.46, "M": 1.42, "color": "#a5f3fc"},
    "rigel": {"name": "Rigel", "ra": 78.634, "dec": -8.201, "d_pc": 260.0, "m_earth": 0.13, "M": -7.84, "color": "#60a5fa"},
    "betelgeuse": {"name": "Betelgeuse", "ra": 88.793, "dec": 7.407, "d_pc": 168.0, "m_earth": 0.42, "M": -5.85, "color": "#fb923c"},
    "proxima centauri": {"name": "Proxima Centauri", "ra": 217.429, "dec": -62.679, "d_pc": 1.30, "m_earth": 11.13, "M": 15.60, "color": "#f87171"},
    "vega": {"name": "Vega", "ra": 279.234, "dec": 38.783, "d_pc": 7.68, "m_earth": 0.03, "M": 0.58, "color": "#e0f2fe"},
    "polaris": {"name": "Polaris", "ra": 37.954, "dec": 89.264, "d_pc": 132.0, "m_earth": 1.98, "M": -3.64, "color": "#fef08a"},
}

def get_star_3d_data(name: str):
    key = name.strip().lower()
    if key in KNOWN_STARS:
        s = KNOWN_STARS[key]
        ra_rad, dec_rad = math.radians(s["ra"]), math.radians(s["dec"])
        x = s["d_pc"] * math.cos(dec_rad) * math.cos(ra_rad)
        y = s["d_pc"] * math.sin(dec_rad)
        z = s["d_pc"] * math.cos(dec_rad) * math.sin(ra_rad)
        return {"name": s["name"], "x": x, "y": y, "z": z, "M": s["M"], "color": s["color"]}

    # Query live SIMBAD TAP for any other star
    try:
        tap_url = "https://" + "simbad.cfa." + "harvard.edu" + "/simbad/sim-tap/sync"
        adql = f"""
        SELECT TOP 1 basic.main_id, basic.ra, basic.dec, basic.plx_value, flux.flux
        FROM basic
        JOIN ident ON basic.oid = ident.oidref
        LEFT JOIN flux ON basic.oid = flux.oidref AND flux.filter = 'V'
        WHERE ident.id = '{name.strip()}'
        """
        r = requests.get(tap_url, params={"request": "doQuery", "lang": "adql", "format": "json", "query": adql}, timeout=8)
        if r.status_code == 200:
            rows = r.json().get("data", [])
            if rows and rows[0][3] and rows[0][3] > 0:
                main_id, ra, dec, plx_mas, v_mag = rows[0]
                d_pc = 1000.0 / plx_mas
                v_mag = v_mag if v_mag is not None else 5.0
                M = v_mag - 5.0 * math.log10(d_pc) + 5.0
                ra_rad, dec_rad = math.radians(ra), math.radians(dec)
                x = d_pc * math.cos(dec_rad) * math.cos(ra_rad)
                y = d_pc * math.sin(dec_rad)
                z = d_pc * math.cos(dec_rad) * math.sin(ra_rad)
                return {"name": main_id, "x": x, "y": y, "z": z, "M": round(M, 2), "color": "#38bdf8"}
    except Exception:
        pass
    return None

@app.post("/api/magnitude-compare")
def compare_magnitudes(req: MagnitudeCompareRequest):
    obs = get_star_3d_data(req.observer) or get_star_3d_data("Sun")
    target_names = [t.strip() for t in req.objects.split(",") if t.strip()]
    results = []

    for t_name in target_names:
        star = get_star_3d_data(t_name)
        if not star or star["name"] == obs["name"]:
            continue
        # Real 3D Euclidean distance in parsecs from the chosen Observer!
        dx = star["x"] - obs["x"]
        dy = star["y"] - obs["y"]
        dz = star["z"] - obs["z"]
        dist_pc = max(0.0000048, math.sqrt(dx*dx + dy*dy + dz*dz))

        # Calculate Apparent Magnitude (m) as seen from the chosen Observer
        m_from_obs = star["M"] + 5.0 * math.log10(dist_pc) - 5.0

        results.append({
            "name": star["name"],
            "dx": dx,
            "dy": dy,
            "dz": dz,
            "distance_pc": round(dist_pc, 2),
            "apparent_m": round(m_from_obs, 2),
            "absolute_M": round(star["M"], 2),
            "color": star["color"]
        })

    # Optional AI mini-summary if Nebius key is active
    summary = f"Viewing {len(results)} object(s) from {obs['name']}. Toggle Apparent vs. Absolute (10 pc) below to compare real 3D distances against intrinsic luminosity."
    if NEBIUS_API_KEY and results:
        client = OpenAI(base_url="https://" + "api.tokenfactory." + "nebius.com" + "/v1/", api_key=NEBIUS_API_KEY)
        comp = client.chat.completions.create(
            model="meta-llama/Llama-3.3-70B-Instruct",
            messages=[
                {"role": "system", "content": "Give a concise 2-sentence astrophysics insight comparing the apparent vs absolute magnitudes from this observer."},
                {"role": "user", "content": f"Observer: {obs['name']}. Stars data: {results}"}
            ]
        )
        summary = comp.choices[0].message.content

    return {"observer": obs["name"], "stars": results, "summary": summary}


@app.post("/api/magnitude-compare")
def compare_magnitudes(req: MagnitudeCompareRequest):
    obs = get_star_3d_data(req.observer)
    if not obs:
        return {"error": f"Observer '{req.observer}' not found in SIMBAD.", "stars": []}

    target_names = [t.strip() for t in req.objects.split(",") if t.strip()]
    results = []
    not_found = []

    for t_name in target_names:
        star = get_star_3d_data(t_name)
        if not star:
            not_found.append(t_name)
            continue
        if star["name"].lower() == obs["name"].lower():
            continue

        # Exact 3D Euclidean distance in parsecs between Observer and Object Observing
        dx = star["x"] - obs["x"]
        dy = star["y"] - obs["y"]
        dz = star["z"] - obs["z"]
        dist_pc = max(0.0000048, math.sqrt(dx*dx + dy*dy + dz*dz))

        # Apparent Magnitude (m) as seen from the chosen Observer
        m_from_obs = star["M"] + 5.0 * math.log10(dist_pc) - 5.0

        results.append({
            "name": star["name"],
            "dx": dx,
            "dy": dy,
            "dz": dz,
            "distance_pc": round(dist_pc, 2),
            "apparent_m": round(m_from_obs, 2),
            "absolute_M": round(star["M"], 2),
            "color": star["color"]
        })

    return {"observer": obs["name"], "stars": results, "not_found": not_found}
