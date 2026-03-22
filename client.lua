local seatbelt = false
local hudVisible = false
local currentHudType = nil

local hudSettings = Config.DefaultSettings or {}

local function round(value)
    return math.floor(value + 0.5)
end

local function sendHud(data)
    SendNUIMessage(data)
end

local function hideHud()
    if hudVisible then
        sendHud({ action = "hide" })
        hudVisible = false
        currentHudType = nil
    end
end

local function getVehicleHudType(vehicle)
    if not vehicle or vehicle == 0 then return nil end

    local model = GetEntityModel(vehicle)

    if IsThisModelAHeli(model) or IsThisModelAPlane(model) then
        return "air"
    end

    if IsThisModelABike(model) or IsThisModelAQuadbike(model) then
        return "bike"
    end

    return "car"
end

local function getSpeed(vehicle)
    local speed = GetEntitySpeed(vehicle)
    if Config.UseMPH then
        return speed * 2.236936
    end
    return speed * 3.6
end

local function getGear(vehicle)
    local gear = GetVehicleCurrentGear(vehicle)
    if gear == 0 then
        return "R"
    end
    return tostring(gear)
end

local function getCarData(vehicle)
    local rpm = GetVehicleCurrentRpm(vehicle) or 0.0
    local fuel = GetVehicleFuelLevel(vehicle) or 0.0
    local engineHealth = GetVehicleEngineHealth(vehicle) or 1000.0
    local bodyHealth = GetVehicleBodyHealth(vehicle) or 1000.0

    return {
        speed = round(getSpeed(vehicle)),
        unit = Config.UseMPH and "MPH" or "KM/H",
        gear = getGear(vehicle),
        rpm = math.floor(math.max(0.0, math.min(1.0, rpm)) * 100),
        fuel = math.floor(math.max(0.0, math.min(100.0, fuel))),
        engine = math.floor((math.max(0.0, math.min(1000.0, engineHealth)) / 1000.0) * 100),
        body = math.floor((math.max(0.0, math.min(1000.0, bodyHealth)) / 1000.0) * 100),
        belt = seatbelt
    }
end

local function getBikeData(vehicle)
    local rpm = GetVehicleCurrentRpm(vehicle) or 0.0
    local fuel = GetVehicleFuelLevel(vehicle) or 0.0
    local engineTemp = GetVehicleEngineTemperature(vehicle) or 0.0
    local bodyHealth = GetVehicleBodyHealth(vehicle) or 1000.0
    local roll = GetEntityRoll(vehicle) or 0.0

    return {
        speed = round(getSpeed(vehicle)),
        unit = Config.UseMPH and "MPH" or "KM/H",
        gear = getGear(vehicle),
        rpm = math.floor(math.max(0.0, math.min(1.0, rpm)) * 100),
        fuel = math.floor(math.max(0.0, math.min(100.0, fuel))),
        temp = round(engineTemp),
        body = math.floor((math.max(0.0, math.min(1000.0, bodyHealth)) / 1000.0) * 100),
        lean = round(math.abs(roll))
    }
end

local function getAirData(vehicle)
    local speed = round(GetEntitySpeed(vehicle) * 1.943844)
    local coords = GetEntityCoords(vehicle)
    local altitude = round(coords.z)
    local heading = round(GetEntityHeading(vehicle))
    local throttle = GetVehicleCurrentRpm(vehicle) or 0.0
    local fuel = GetVehicleFuelLevel(vehicle) or 0.0
    local pitch = round(GetEntityPitch(vehicle) or 0.0)
    local roll = round(GetEntityRoll(vehicle) or 0.0)
    local vel = GetEntityVelocity(vehicle)
    local vs = round(vel.z * 1.9685) / 10.0

    return {
        speed = speed,
        unit = "KTS",
        altitude = altitude,
        heading = heading,
        throttle = math.floor(math.max(0.0, math.min(1.0, throttle)) * 100),
        fuel = math.floor(math.max(0.0, math.min(100.0, fuel))),
        pitch = pitch,
        roll = roll,
        vs = vs,
        power = math.floor(math.max(0.0, math.min(1.0, throttle)) * 100),
        rpm = math.floor(math.max(0.0, math.min(1.0, throttle)) * 100),
        temp = round(60 + (throttle * 40)),
        amps = 13.1,
        volts = 12
    }
end

RegisterNUICallback("closeAdmin", function(_, cb)
    SetNuiFocus(false, false)
    cb("ok")
end)

RegisterNUICallback("saveSettings", function(data, cb)
    hudSettings = data or hudSettings
    sendHud({ action = "applySettings", settings = hudSettings })
    cb("ok")
end)

RegisterNUICallback("resetSettings", function(_, cb)
    hudSettings = Config.DefaultSettings
    sendHud({ action = "applySettings", settings = hudSettings })
    cb("ok")
end)

RegisterCommand(Config.AdminCommand, function()
    SetNuiFocus(true, true)
    sendHud({
        action = "toggleAdmin",
        open = true,
        settings = hudSettings,
        hudType = currentHudType or "car"
    })
end, false)

RegisterCommand(Config.ResetCommand, function()
    hudSettings = Config.DefaultSettings
    sendHud({ action = "applySettings", settings = hudSettings })
end, false)

RegisterCommand("seatbelt", function()
    local ped = PlayerPedId()
    local vehicle = GetVehiclePedIsIn(ped, false)

    if vehicle ~= 0 and getVehicleHudType(vehicle) == "car" then
        seatbelt = not seatbelt
    end
end, false)

CreateThread(function()
    while true do
        local ped = PlayerPedId()
        local vehicle = GetVehiclePedIsIn(ped, false)

        if vehicle ~= 0 and GetPedInVehicleSeat(vehicle, -1) == ped then
            local hudType = getVehicleHudType(vehicle)
            currentHudType = hudType

            local payload = {
                action = "show",
                hudType = hudType,
                settings = hudSettings
            }

            if hudType == "car" then
                payload.data = getCarData(vehicle)
            elseif hudType == "bike" then
                payload.data = getBikeData(vehicle)
            elseif hudType == "air" then
                payload.data = getAirData(vehicle)
            end

            sendHud(payload)
            hudVisible = true
        else
            hideHud()
        end

        Wait(Config.RefreshRate)
    end
end)
