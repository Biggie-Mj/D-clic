"""Parcours V3, depuis la racine du dépôt avec Playwright et Chromium."""
import functools
import http.server
import json
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory="docs")) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def click(label):
        page.get_by_role("button", name=label, exact=True).first.click()

    def read(key):
        return page.evaluate("""key => new Promise(resolve => {
          const req = indexedDB.open('declic-clairiere')
          req.onsuccess = () => {
            const query = req.result.transaction('journal').objectStore('journal').get(key)
            query.onsuccess = () => resolve(query.result)
          }
        })""", key)

    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    page.context.set_offline(True)
    page.reload()
    click("Recueil")
    page.fill("#lookup", "aemo")
    page.locator(".guideNotice .round").first.click()
    page.locator(".guideNotice button").last.click()
    click("Retour au recueil")
    click("Accueil")
    click("Commencer")
    page.locator(".options .option").filter(has_text="OFPRA").click()
    click("Vérifier")
    click("J’ai hésité")
    assert page.evaluate("document.documentElement.scrollWidth") == 390
    app = read("app")
    assert app["events"][0]["ok"] and app["events"][0]["doubt"]
    assert list(app["marks"].values())[0]["doubt"]
    assert len(app["guidePins"]) == 1
    page.set_viewport_size({"width": 820, "height": 1180})
    page.reload()
    page.get_by_text("Révision espacée · 2/10", exact=True).first.wait_for()
    assert page.evaluate("document.documentElement.scrollWidth") == 820

    # Remplacer uniquement la base temporaire du navigateur de test.
    app.update(catalogEdition=2, events=[], marks={}, session=None, off=[], page="home", rev=10)
    book = json.loads(Path("DEES.json").read_text(encoding="utf-8"))
    app["fav"] = [book["cards"][0]["id"]]
    page.evaluate("""state => new Promise(resolve => {
      const req = indexedDB.open('declic-clairiere')
      req.onsuccess = () => {
        const tx = req.result.transaction('journal','readwrite')
        for(const k in state) tx.objectStore('journal').put(state[k], k)
        tx.oncomplete = () => resolve(true)
      }
    })""", dict(app=app, cards=book))
    for _ in range(2):
        page.reload()
        page.get_by_role("button", name="Commencer", exact=True).first.wait_for()
        migrated = read("app")
        assert len(migrated["off"]) == 1183 and migrated["fav"] == app["fav"]
        assert len(read("cards")["cards"]) == 1757
    assert not errors, errors
    browser.close()
    server.shutdown()
    print("Recueil, lecture, hésitation, reprise hors ligne et migration OK")
