#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClientSecureBearSSL.h>
#include <ArduinoJson.h>

// -------------------------------
// CONFIGURATION
// -------------------------------
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// No trailing slash.
const char* SERVER_BASE_URL = "https://YOUR-PROJECT.vercel.app";
const char* DEVICE_ID = "washroom-1";
const char* DEVICE_API_KEY = "change-this-device-key";

#define RELAY_PIN D1

// Most common 5V relay modules are active LOW.
#define RELAY_ON LOW
#define RELAY_OFF HIGH

const unsigned long POLL_INTERVAL_MS = 1000;
const unsigned long UNLOCK_TIME_MS = 3000;

unsigned long lastPoll = 0;
unsigned long unlockedAt = 0;
bool doorUnlocked = false;

void unlockDoor() {
  if (doorUnlocked) return;

  Serial.println("UNLOCK COMMAND RECEIVED");
  digitalWrite(RELAY_PIN, RELAY_ON);
  doorUnlocked = true;
  unlockedAt = millis();
}

void relockIfNeeded() {
  if (doorUnlocked && millis() - unlockedAt >= UNLOCK_TIME_MS) {
    digitalWrite(RELAY_PIN, RELAY_OFF);
    doorUnlocked = false;
    Serial.println("DOOR RELOCKED");
  }
}

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("Connecting to WiFi");
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.println("WiFi connected");
  Serial.print("ESP IP: ");
  Serial.println(WiFi.localIP());
}

void pollDoorCommand() {
  if (WiFi.status() != WL_CONNECTED) return;

  BearSSL::WiFiClientSecure client;
  // DEMO: accepts the server TLS certificate without validating the CA.
  // For production, install/verify the server CA instead.
  client.setInsecure();

  HTTPClient http;
  String url = String(SERVER_BASE_URL) +
               "/api/device/command?device_id=" +
               DEVICE_ID;

  if (!http.begin(client, url)) {
    Serial.println("HTTP begin failed");
    return;
  }

  http.addHeader("X-Device-Key", DEVICE_API_KEY);
  http.setTimeout(7000);

  int code = http.GET();

  if (code == HTTP_CODE_OK) {
    String payload = http.getString();

    StaticJsonDocument<768> doc;
    DeserializationError error = deserializeJson(doc, payload);

    if (!error && !doc["command"].isNull()) {
      const char* action = doc["command"]["action"] | "";

      if (strcmp(action, "unlock") == 0) {
        unlockDoor();
      }
    }
  } else if (code > 0) {
    Serial.print("Server HTTP status: ");
    Serial.println(code);
  } else {
    Serial.print("HTTP error: ");
    Serial.println(http.errorToString(code));
  }

  http.end();
}

void setup() {
  Serial.begin(115200);
  delay(100);

  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, RELAY_OFF);

  Serial.println();
  Serial.println("Washroom Door Controller");
  connectWiFi();
}

void loop() {
  relockIfNeeded();

  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  if (millis() - lastPoll >= POLL_INTERVAL_MS) {
    lastPoll = millis();
    pollDoorCommand();
  }

  delay(10);
}
