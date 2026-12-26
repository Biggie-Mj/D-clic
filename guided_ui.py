"""Parcours V4, depuis la racine du dépôt avec Playwright et Chromium."""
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
    click("Marquer comme lue")
    page.locator(".guideNotice button").last.click()
    click("Retour au recueil")
    click("Accueil")
    click("Séances")
    click("QCM")
    click("Commencer · 10 questions")
    state = read("app")["session"]
    cards = {c["id"]: c for c in read("cards")["cards"]}
    assert len({cards[i]["tags"][0] for i in state["queue"]}) == 4
    first = state["queue"][0]
    idx = state["orders"][first].index(cards[first]["correctOptionIds"][0])
    page.locator(".options .option").nth(idx).click()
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

    resumed = read("app")["session"]
    assert resumed["queue"] == state["queue"] and resumed["orders"] == state["orders"]
    click("Pause et reprise")
    click("Progrès")
    click("30 jours")
    assert page.locator(".daycell").count() == 30
    assert "1 / 1000" in page.locator(".reading4").inner_text()
    page.locator(".rhythm button.chip").click()
    click("Fermer")
    click("Séances")
    page.select_option("#oneGroup", "dees02")
    click("Dates")
    click("Libre")
    click("5")
    assert page.input_value("#oneGroup") == "dees02"
    assert page.locator(".launch").get_by_role("button").inner_text().endswith("5 questions")
    page.on("dialog", lambda d: d.accept())
    click("Commencer · 5 questions")
    selected = read("app")["session"]
    assert all("dees02" in cards[i]["groupIds"] and "Dates" in cards[i]["tags"] for i in selected["queue"])
    click("Pause et reprise")
    click("Séances")
    click("Commencer · 5 questions")
    assert not set(selected["queue"]).intersection(read("app")["session"]["queue"])
    click("Pause et reprise")
    click("Séances")
    click("Réinitialiser")
    click("Identifier")
    click("Commencer · 10 questions")
    for grade in range(3):
        page.wait_for_timeout(350)
        assert not page.locator(".selfGrade").count()
        page.locator(".front").click()
        assert page.locator(".back a").count()
        page.locator(".selfGrade button").nth(grade).click()
    page.wait_for_timeout(350)
    result = read("app")
    recent = result["events"][-3:]
    assert [(e["ok"], e["doubt"]) for e in recent] == [(False, False), (True, True), (True, False)]
    assert all(e["direction"]=="identify" for e in recent)
    assert all(e["card"] in result["marks"] for e in recent)
    click("Pause et reprise")
    click("Progrès")
    assert "1 / 3 sans hésitation" in page.locator("body").inner_text()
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
        assert len(read("cards")["cards"]) == 2664
    assert not errors, errors
    browser.close()
    server.shutdown()
    print("Recueil, lecture, hésitation, reprise hors ligne et migration OK")
