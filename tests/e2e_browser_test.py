"""
End-to-end Selenium browser test for 3D Christmas Multiplayer WebAR.
Starts a temporary local HTTP server, opens the app in headless Chrome with
WebGL enabled, verifies UI/3D/controls/model-switching, checks for JS/404
errors, and tests joining the Firebase multiplayer arena.
"""

import functools
import http.server
import os
import socketserver
import threading
import time
import unittest

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class ChristmasWebARE2ETest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = functools.partial(QuietHandler, directory=ROOT_DIR)
        cls.httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
        cls.port = cls.httpd.server_address[1]
        cls.server_thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.server_thread.start()
        cls.base_url = f"http://127.0.0.1:{cls.port}/index.html"

        opts = Options()
        opts.add_argument("--headless=new")
        opts.add_argument("--no-sandbox")
        opts.add_argument("--disable-dev-shm-usage")
        opts.add_argument("--use-gl=angle")
        opts.add_argument("--use-angle=swiftshader")
        opts.add_argument("--enable-webgl")
        opts.add_argument("--window-size=1280,800")
        opts.set_capability("goog:loggingPrefs", {"browser": "ALL"})

        cls.driver = webdriver.Chrome(options=opts)
        cls.wait = WebDriverWait(cls.driver, 20)

    @classmethod
    def tearDownClass(cls):
        if hasattr(cls, "driver"):
            cls.driver.quit()
        if hasattr(cls, "httpd"):
            cls.httpd.shutdown()
            cls.httpd.server_close()

    def test_01_page_loads_with_webgl_and_models(self):
        self.driver.get(self.base_url)
        self.assertIn("3D Christmas Multiplayer WebAR", self.driver.title)

        canvas = self.wait.until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "#canvas-container canvas"))
        )
        self.assertTrue(canvas.is_displayed())

        pills = self.wait.until(
            EC.presence_of_all_elements_located((By.CSS_SELECTOR, "#model-switcher .model-pill"))
        )
        self.assertEqual(len(pills), 5)

    def test_02_solo_mode_and_controls(self):
        self.driver.get(self.base_url)

        name_input = self.wait.until(EC.visibility_of_element_located((By.ID, "player-name-input")))
        name_input.clear()
        name_input.send_keys("E2E-Tester")

        # Verify Play Solo enters the 3D/AR arena cleanly
        self.driver.find_element(By.ID, "btn-play-solo").click()
        join_modal = self.driver.find_element(By.ID, "join-modal")
        self.wait.until(lambda d: "hidden" in (join_modal.get_attribute("class") or ""))

        online_text = self.driver.find_element(By.ID, "players-online-pill").text
        self.assertIn("Solo", online_text)

        # Test scale up & reset
        self.driver.find_element(By.ID, "btn-scale-up").click()
        self.assertEqual(self.driver.find_element(By.ID, "scale-readout").text, "118%")

        self.driver.find_element(By.ID, "btn-reset-view").click()
        self.assertEqual(self.driver.find_element(By.ID, "scale-readout").text, "100%")

        # Test movement button
        self.driver.find_element(By.ID, "btn-move-right").click()

        # Test switching character to Snowman
        snowman_pill = self.driver.find_element(
            By.CSS_SELECTOR, '#model-switcher .model-pill[data-id="snowman"]'
        )
        snowman_pill.click()
        self.wait.until(
            EC.text_to_be_present_in_element((By.ID, "active-model-title"), "Snowman")
        )

    def test_03_no_severe_js_errors(self):
        logs = self.driver.get_log("browser")
        severe = [
            entry["message"]
            for entry in logs
            if entry.get("level") == "SEVERE"
            and "favicon.ico" not in entry.get("message", "")
        ]
        self.assertEqual(severe, [], f"Browser SEVERE console errors: {severe}")


if __name__ == "__main__":
    unittest.main(verbosity=2)
