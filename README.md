🚗 FiveM Advanced Vehicle HUD

A lightweight, modern and optimised vehicle HUD for FiveM featuring multiple layouts for different vehicle types.

Designed for performance, scalability and clean UI integration.

✨ Features
🚘 Automatic Vehicle Type Detection
Car HUD
Bike HUD
Air HUD (Helicopters & Planes)
⚡ Optimised Update Loops
Smart polling intervals
Reduced client performance impact
Sleeps when player is not in a vehicle
🎯 Real-time Vehicle Data
Speed (MPH / KMH configurable)
Gear display
RPM bar
Fuel level
Engine health
Body health
🎛️ Config Driven
Toggle MPH / KMH
Easy future expansion
Clean editable config file
🎨 Modern NUI Interface
Lightweight HTML / CSS / JS
Easy to redesign
Clean separation from Lua logic
📦 Installation
Drag the resource into your resources folder
Add to your server.cfg
ensure fivem_vehicle_hud
Restart the server
⚙️ Configuration

Open:

config.lua
Speed Units
Config.UseMPH = true

Set to:

true  = MPH  
false = KMH
🧠 How It Works

The HUD automatically activates when a player enters a vehicle.

Vehicle type is detected using GTA natives:

Cars → Default layout
Bikes → Compact layout
Aircraft → Flight layout

HUD will hide automatically when leaving the vehicle.

📁 Resource Structure
fivem_vehicle_hud
│
├── client.lua
├── config.lua
└── html
    ├── index.html
    ├── style.css
    └── app.js

Lua handles game logic and data collection.
NUI handles all visual rendering.

🔧 Performance

This HUD is designed to be lightweight.

Does not run heavy loops when player is on foot
Uses optimised update intervals
Minimal NUI message spam

Suitable for high-population servers.

🚀 Planned Features
Seatbelt system
Crash / eject detection
Indicator signals
Nitro integration
UI theme switching
Server export support
