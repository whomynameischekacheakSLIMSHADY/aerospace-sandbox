const UNIVERSAL_GAS_CONSTANT = 8.314462618;
    const STANDARD_GRAVITY = 9.80665;
    const AIR_DENSITY_SL = 1.225;

    const PROPELLANT_CLASSES = {
        HYDROLOX: {
            name: "Liquid Hydrogen / Liquid Oxygen (Hydrolox)",
            gamma: 1.26, tc: 3250.0, mw_gas: 0.0100, cleanliness_score: 100,
            emissions: "100% Water Vapor (H₂O) — Zero Carbon Emissions",
            hazards: [
                "Cryogenic Hazard: LH₂ (-253°C) and LOX (-183°C) cause severe cold burns and structural embrittlement.",
                "Flammability Risk: Wide flammability limits in air; requires strict inert-gas purging.",
                "Boil-Off Pressure: Rapid vaporization requires continuous pressure-relief venting."
            ],
            citation: "NASA SP-8089 / CEA Reference"
        },
        METHALOX: {
            name: "Liquid Methane / Liquid Oxygen (Methalox)",
            gamma: 1.20, tc: 3550.0, mw_gas: 0.0205, cleanliness_score: 82,
            emissions: "Water Vapor (H₂O) + Carbon Dioxide (CO₂) — Low Soot / Clean Burn",
            hazards: [
                "Cryogenic Hazard: LCH₄ (-161°C) and LOX (-183°C) require insulated thermal management.",
                "Asphyxiation & Fire Risk: Vaporized methane is flammable and displaces breathable oxygen.",
                "High Thermal Load: 3550 K chamber temperature demands regenerative cooling."
            ],
            citation: "NASA TM-2019-220233"
        },
        ETHALOX: {
            name: "Bio-Ethanol / Liquid Oxygen (Ethalox)",
            gamma: 1.21, tc: 3340.0, mw_gas: 0.0238, cleanliness_score: 76,
            emissions: "Water Vapor (H₂O) + Bio-Carbon Dioxide (CO₂) — Non-Toxic",
            hazards: [
                "Oxidizer Reactivity: Liquid Oxygen accelerates combustion on contact with organic materials.",
                "Vapor Flammability: Ethanol vapors are flammable at room temperature (Flash point: 13°C)."
            ],
            citation: "NASA Historical Propulsion Archive (Redstone/V-2 Class)"
        },
        COLD_GAS_N2: {
            name: "Compressed Nitrogen Cold-Gas Thruster (N₂)",
            gamma: 1.40, tc: 295.0, mw_gas: 0.02801, cleanliness_score: 100,
            emissions: "100% Pure Nitrogen Gas (N₂) — Zero Combustion / Zero Pollution",
            hazards: [
                "High-Pressure Stored Energy: Pressurized tanks pose rupture risks if over-pressurized.",
                "Asphyxiation Risk: High concentrations in enclosed spaces displace oxygen."
            ],
            citation: "NASA Small Spacecraft Technology State-of-the-Art"
        }
    };

    function getSafeNumber(id, fallback) {
        const el = document.getElementById(id);
        if (!el || el.value === "" || el.value === null) return fallback;
        const parsed = parseFloat(el.value);
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
    }

    function getSafeSignedNumber(id, fallback) {
        const el = document.getElementById(id);
        if (!el || el.value === "" || el.value === null) return fallback;
        const parsed = parseFloat(el.value);
        return Number.isFinite(parsed) ? parsed : fallback;
    }

     let postFlightSamples = [];

     function drawAdvancedCanvas(points, windRuns) {
         const canvas = document.getElementById('advancedFlightCanvas');
         if (!canvas) return;
         const ctx = canvas.getContext('2d');
         const w = canvas.width, h = canvas.height;
         ctx.clearRect(0, 0, w, h);
         ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, w, h);
         ctx.strokeStyle = "rgba(56,189,248,.18)";
         for (let x = 40; x < w; x += 55) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
         for (let y = 20; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

         const maxX = Math.max(1000, ...points.map(p => Math.abs(p.x)));
         const maxY = Math.max(1000, ...points.map(p => p.alt));
         ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2;
         ctx.beginPath();
         points.forEach((p, i) => {
             const x = w / 2 + (p.x / maxX) * (w * 0.42);
             const y = h - 20 - (p.alt / maxY) * (h - 40);
             if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
         });
         ctx.stroke();

         ctx.fillStyle = "#94a3b8"; ctx.font = "11px monospace";
         ctx.fillText(`Concept gravity-turn | ${points.length} samples | downrange ${Math.max(...points.map(p => p.x)).toFixed(0)} m`, 12, 16);
         ctx.fillStyle = "#4ade80";
         windRuns.forEach((run, i) => {
             ctx.fillRect(w / 2 + (run / maxX) * (w * 0.42), h - 18 - (i % 3), 2, 2);
         });
     }

     function runAdvancedFlightStudy() {
         const stageOneDv = Math.max(0, getSafeNumber('stageOneDv', 2400));
         const stageTwoDv = Math.max(0, getSafeNumber('stageTwoDv', 5400));
         const stageOneBurnS = Math.max(10, getSafeSignedNumber('stageOneBurnS', 170));
         const stageSepDelayS = Math.max(0, getSafeSignedNumber('stageSepDelayS', 4));
         const windElement = document.getElementById('simWindMs');
         const wind = windElement && Number.isFinite(parseFloat(windElement.value)) ? parseFloat(windElement.value) : 3;
         const runs = Math.max(25, Math.min(2000, Math.round(getSafeNumber('simRuns', 250))));
         const points = [];
         const totalDv = stageOneDv + stageTwoDv;
         const dt = 1;
         let t = 0, x = 0, alt = 0, vx = 0, vy = 0;
         let stage = "LAUNCH", mecoTime = null, sepTime = null, sesOneTime = null;
         let maxQ = { value: 0, alt: 0, time: 0 };
         let finalSpeedMps = 0;

         while (t <= 620) {
             if (stage === "LAUNCH" && t >= stageOneBurnS) {
                 stage = "MECO";
                 mecoTime = t;
             }
             if (stage === "MECO" && t >= mecoTime + stageSepDelayS) {
                 stage = "SEPARATION";
                 sepTime = t;
                 vx *= 0.9;
                 vy *= 0.9;
             }
             if (stage === "SEPARATION") {
                 stage = "SES-1";
                 sesOneTime = t;
             }

             const rho = 1.225 * Math.exp(-Math.max(0, alt) / 8500);
             const speed = Math.sqrt(vx * vx + vy * vy);
             const dynamicPressure = 0.5 * rho * speed * speed;
             if (dynamicPressure > maxQ.value) maxQ = { value: dynamicPressure, alt, time: t };

             const pitch = stage === "SES-1"
                 ? Math.max(12, 78 - (t - sesOneTime) * 0.16) * Math.PI / 180
                 : Math.min(82, 8 + t * 0.38) * Math.PI / 180;
             const stageOneAccel = 26 + 14 * (stageOneDv / 2400);
             const stageTwoAccel = 8 + 10 * (stageTwoDv / 5400);
             const thrustAccel = stage === "LAUNCH" ? stageOneAccel : (stage === "SES-1" ? stageTwoAccel : 0);

             vx += (thrustAccel * Math.cos(pitch) + wind * 0.004) * dt;
             vy += (thrustAccel * Math.sin(pitch) - STANDARD_GRAVITY) * dt;
             x += vx * dt;
             alt += vy * dt;
             finalSpeedMps = Math.sqrt(vx * vx + vy * vy);

             if (stage === "SES-1" && t >= sesOneTime + 380) stage = "COAST";
             if (alt < 0) alt = 0;
             if (t % 5 === 0) points.push({ t, x: x + wind * t * 0.35, alt: Math.max(0, alt) });
             t += dt;
             if (alt <= 0 && t > stageSepDelayS + stageOneBurnS + 1) break;
         }

         const windRuns = [];
         let sumImpact = 0;
         for (let i = 0; i < runs; i++) {
             const randomWind = wind + (Math.random() + Math.random() + Math.random() - 1.5) * 12;
             const dispersion = randomWind * (20 + Math.random() * 18);
             windRuns.push(dispersion);
             sumImpact += dispersion;
         }
         const meanImpact = sumImpact / runs;
         const spread = Math.sqrt(windRuns.reduce((s, v) => s + (v - meanImpact) ** 2, 0) / runs);
         document.getElementById('advancedFlightResult').innerHTML =
             `<strong>${totalDv.toFixed(0)} m/s conceptual total Delta-V.</strong> ` +
             `Estimated peak: ${(Math.max(...points.map(p => p.alt)) / 1000).toFixed(1)} km. ` +
             `Monte Carlo mean drift: ${meanImpact.toFixed(0)} m; 1σ dispersion: ${spread.toFixed(0)} m. ` +
             `<br>MECO: ${mecoTime === null ? "not reached" : mecoTime + " s"} | ` +
             `Stage Sep: ${sepTime === null ? "not reached" : sepTime + " s"} | ` +
             `SES-1: ${sesOneTime === null ? "not reached" : sesOneTime + " s"} | ` +
             `Max-Q: ${(maxQ.value / 1000).toFixed(2)} kPa at ${(maxQ.alt / 1000).toFixed(2)} km (${maxQ.time} s) | ` +
             `Final 2D speed: ${finalSpeedMps.toFixed(0)} m/s (${(finalSpeedMps / 7800 * 100).toFixed(0)}% of 7.8 km/s target). ` +
             `<span style="color:var(--amber)">Concept only—not orbital or landing authorization.</span>`;
         drawAdvancedCanvas(points, windRuns);
     }

     function parseAltimeterCsv(text) {
         return text.split(/\r?\n/)
             .map(line => line.trim())
             .filter(Boolean)
             .filter((line, index) => index !== 0 || !/^(time|t)[,\s]/i.test(line))
             .map(line => line.split(/[,\s]+/).map(Number))
             .filter(v => v.length >= 2 && Number.isFinite(v[0]) && Number.isFinite(v[1]))
             .map(v => ({ t: v[0], alt: v[1] }));
     }

     function loadAltimeterCsv() {
         postFlightSamples = parseAltimeterCsv(document.getElementById('telemetryCsv').value);
         if (!postFlightSamples.length) {
            updateAltimeterSummary([]);
            drawPostFlightOverlay(lastSimData ? lastSimData.points : []);
             return;
         }
         drawPostFlightOverlay(lastSimData ? lastSimData.points : []);
     }

     function clearAltimeterCsv() {
         postFlightSamples = [];
         document.getElementById('telemetryCsv').value = "";
        updateAltimeterSummary([]);
        drawPostFlightOverlay(lastSimData ? lastSimData.points : []);
     }

     function loadExampleAltimeterCsv() {
         document.getElementById('telemetryCsv').value =
            "0,0\n5,220\n10,760\n15,1450\n20,2200\n25,2850\n30,3300\n35,3020\n40,2450\n45,1500\n50,500\n55,0";
         loadAltimeterCsv();
     }

     function updateAltimeterSummary(predictedPoints) {
         const count = document.getElementById('altimeterSampleCount');
         const peak = document.getElementById('altimeterPeak');
         const rms = document.getElementById('altimeterRms');
         if (!count || !peak || !rms) return;
         count.textContent = String(postFlightSamples.length);
         peak.textContent = postFlightSamples.length
             ? `${Math.max(...postFlightSamples.map(p => p.alt)).toFixed(0)} m`
             : "--";

         const predicted = predictedPoints || [];
         let rmsError = null;
         if (predicted.length > 1 && postFlightSamples.length > 1) {
             const residuals = postFlightSamples.map(actual => {
                 let nearest = predicted[0];
                 predicted.forEach(sample => {
                     if (Math.abs(sample.t - actual.t) < Math.abs(nearest.t - actual.t)) nearest = sample;
                 });
                 return actual.alt - nearest.alt;
             });
             rmsError = Math.sqrt(residuals.reduce((sum, residual) => sum + residual * residual, 0) / residuals.length);
         }
         rms.textContent = rmsError === null ? "--" : `${rmsError.toFixed(1)} m`;
     }

     function drawPostFlightOverlay(predictedPoints) {
         const canvas = document.getElementById('postFlightCanvas');
         if (!canvas) return;
         const ctx = canvas.getContext('2d');
         const w = canvas.width, h = canvas.height;
         ctx.clearRect(0, 0, w, h);
         ctx.fillStyle = "#0a1019";
         ctx.fillRect(0, 0, w, h);
         const predicted = predictedPoints || (typeof trajectoryPoints !== "undefined" ? [] : []);
         const all = predicted.concat(postFlightSamples);
         const maxT = Math.max(1, ...all.map(p => p.t));
         const maxAlt = Math.max(100, ...all.map(p => p.alt));
         const left = 52, right = 18, top = 34, bottom = 34;
         const plotW = w - left - right;
         const plotH = h - top - bottom;
         const xFor = t => left + (t / maxT) * plotW;
         const yFor = alt => h - bottom - (alt / maxAlt) * plotH;

         ctx.strokeStyle = "rgba(148,163,184,.16)";
         ctx.fillStyle = "#7f91a6";
         ctx.font = "10px monospace";
         ctx.textAlign = "right";
         ctx.textBaseline = "middle";
         for (let i = 0; i <= 5; i++) {
             const alt = maxAlt * i / 5;
             const y = yFor(alt);
             ctx.beginPath();
             ctx.moveTo(left, y);
             ctx.lineTo(w - right, y);
             ctx.stroke();
             ctx.fillText(`${alt >= 1000 ? (alt / 1000).toFixed(1) + "k" : alt.toFixed(0)} m`, left - 8, y);
         }
         ctx.textAlign = "center";
         ctx.textBaseline = "top";
         for (let i = 0; i <= 5; i++) {
             const t = maxT * i / 5;
             const x = xFor(t);
             ctx.beginPath();
             ctx.moveTo(x, top);
             ctx.lineTo(x, h - bottom);
             ctx.stroke();
             ctx.fillText(`${t.toFixed(t < 10 ? 1 : 0)} s`, x, h - bottom + 10);
         }

         if (predicted.length > 1) {
            ctx.beginPath();
             predicted.forEach((p, i) => {
                const x = xFor(p.t);
                const y = yFor(p.alt);
                 if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            });
            ctx.lineTo(xFor(predicted[predicted.length - 1].t), yFor(0));
            ctx.lineTo(xFor(predicted[0].t), yFor(0));
            ctx.closePath();
            const predictedArea = ctx.createLinearGradient(0, top, 0, h - bottom);
            predictedArea.addColorStop(0, "rgba(56,189,248,.20)");
            predictedArea.addColorStop(1, "rgba(56,189,248,.02)");
            ctx.fillStyle = predictedArea;
            ctx.fill();

            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            predicted.forEach((p, i) => {
                const x = xFor(p.t);
                const y = yFor(p.alt);
                if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            });
            ctx.stroke();
         }
         if (postFlightSamples.length > 1) {
            ctx.strokeStyle = "#4ade80";
            ctx.lineWidth = 2;
            ctx.beginPath();
             postFlightSamples.forEach((p, i) => {
                const x = xFor(p.t);
                const y = yFor(p.alt);
                 if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            });
            ctx.stroke();
            postFlightSamples.forEach(p => {
                ctx.beginPath();
                ctx.arc(xFor(p.t), yFor(p.alt), 3.2, 0, Math.PI * 2);
                ctx.fillStyle = "#4ade80";
                ctx.fill();
                ctx.strokeStyle = "#0a1019";
                ctx.lineWidth = 1.5;
                ctx.stroke();
            });
         }

         let rmsError = null;
         if (predicted.length > 1 && postFlightSamples.length > 1) {
             const residuals = postFlightSamples.map(actual => {
                 let nearest = predicted[0];
                 predicted.forEach(sample => {
                     if (Math.abs(sample.t - actual.t) < Math.abs(nearest.t - actual.t)) nearest = sample;
                 });
                 return actual.alt - nearest.alt;
             });
             rmsError = Math.sqrt(residuals.reduce((sum, residual) => sum + residual * residual, 0) / residuals.length);
         }

         ctx.textAlign = "left";
         ctx.textBaseline = "middle";
         ctx.font = "700 11px sans-serif";
         ctx.strokeStyle = "#38bdf8";
         ctx.lineWidth = 3;
         ctx.beginPath(); ctx.moveTo(left + 2, 17); ctx.lineTo(left + 24, 17); ctx.stroke();
         ctx.fillStyle = "#b8c7d9";
         ctx.fillText("Predicted", left + 30, 17);
         ctx.strokeStyle = "#4ade80";
         ctx.lineWidth = 2;
         ctx.beginPath(); ctx.moveTo(left + 108, 17); ctx.lineTo(left + 130, 17); ctx.stroke();
         ctx.fillStyle = "#b8c7d9";
         ctx.fillText("Real flight", left + 136, 17);

         if (!postFlightSamples.length) {
             ctx.textAlign = "center";
             ctx.textBaseline = "middle";
             ctx.fillStyle = "rgba(184,199,217,.82)";
             ctx.font = "700 12px sans-serif";
             ctx.fillText("Add flight readings, then click Compare", left + plotW / 2, top + plotH / 2);
         } else if (rmsError !== null) {
             ctx.textAlign = "right";
             ctx.fillStyle = "#07111d";
             ctx.fillRect(w - 132, 7, 114, 20);
             ctx.fillStyle = "#55d6a5";
             ctx.font = "800 10px monospace";
             ctx.fillText(`Difference ${rmsError.toFixed(1)} m`, w - 18, 17);
         }

         updateAltimeterSummary(predicted);
     }

     let serialPort = null;
     let serialReader = null;
     let serialKeepReading = false;
     let serialSamples = [];

     async function connectSerial() {
         if (!("serial" in navigator)) {
             document.getElementById('serialStatus').textContent = "Web Serial unavailable: use Chrome/Edge and HTTPS.";
             return;
         }
         try {
             serialPort = await navigator.serial.requestPort();
             await serialPort.open({ baudRate: 115200 });
             serialKeepReading = true;
             document.getElementById('serialStatus').textContent = "Connected";
             serialReader = serialPort.readable.getReader();
             serialReadLoop();
         } catch (error) {
             document.getElementById('serialStatus').textContent = `Connection: ${error.message}`;
         }
     }

     async function serialReadLoop() {
         const decoder = new TextDecoder();
         let buffer = "";
         try {
             while (serialKeepReading && serialReader) {
                 const { value, done } = await serialReader.read();
                 if (done) break;
                 buffer += decoder.decode(value, { stream: true });
                 let newline = buffer.indexOf("\n");
                 while (newline >= 0) {
                     const line = buffer.slice(0, newline).trim();
                     buffer = buffer.slice(newline + 1);
                     ingestSerialLine(line);
                     newline = buffer.indexOf("\n");
                 }
             }
         } catch (error) {
             document.getElementById('serialStatus').textContent = `Read error: ${error.message}`;
         }
     }

     function ingestSerialLine(line) {
         let data = null;
         try { data = JSON.parse(line); } catch (_) {
             const values = line.split(/[,\s]+/).map(Number);
             if (values.length >= 2 && values.every(Number.isFinite)) data = { t: values[0], alt: values[1] };
         }
         if (!data) return;
         const t = Number(data.t ?? data.time_s ?? serialSamples.length);
         const alt = Number(data.alt ?? data.altitude_m);
         if (!Number.isFinite(t) || !Number.isFinite(alt)) return;
         serialSamples.push({ t, alt });
         if (serialSamples.length > 1200) serialSamples.shift();
         drawSerialCanvas();
     }

     function drawSerialCanvas() {
         const canvas = document.getElementById('serialCanvas');
         if (!canvas) return;
         const ctx = canvas.getContext('2d');
         const w = canvas.width, h = canvas.height;
         ctx.clearRect(0, 0, w, h);
         ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, w, h);
         if (!serialSamples.length) return;
         const maxT = Math.max(1, ...serialSamples.map(p => p.t));
         const maxAlt = Math.max(100, ...serialSamples.map(p => p.alt));
         ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 2; ctx.beginPath();
         serialSamples.forEach((p, i) => {
             const x = 45 + (p.t / maxT) * (w - 60);
             const y = h - 20 - (p.alt / maxAlt) * (h - 45);
             if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
         });
         ctx.stroke();
         ctx.fillStyle = "#94a3b8"; ctx.font = "11px monospace";
         ctx.fillText(`${serialSamples.length} samples | max ${maxAlt.toFixed(1)} m`, 12, 16);
     }

     async function disconnectSerial() {
         serialKeepReading = false;
         if (serialReader) {
             try { await serialReader.cancel(); } catch (_) {}
             serialReader = null;
         }
         if (serialPort) {
             try { await serialPort.close(); } catch (_) {}
             serialPort = null;
         }
         document.getElementById('serialStatus').textContent = "Disconnected";
     }

     function saveFleetProfile() {
         let profiles = [];
         try { profiles = JSON.parse(localStorage.getItem('aeroFleetProfiles') || '[]'); } catch (_) {}
         const profile = {
             savedAt: new Date().toISOString(),
             bodyCm: getSafeNumber('body_diameter_cm', 14),
             wetKg: getSafeNumber('liftoff_mass_kg', 18),
             dryKg: getSafeNumber('dry_mass_kg', 7),
             targetKm: getSafeNumber('target_altitude_km', 5),
             predicted: lastSimData ? lastSimData.points.map(p => ({ t: p.t, alt: p.alt })) : [],
             actual: serialSamples.length ? serialSamples.map(p => ({ t: p.t, alt: p.alt })) : postFlightSamples.slice()
         };
         profiles.push(profile);
         if (profiles.length > 20) profiles.shift();
         localStorage.setItem('aeroFleetProfiles', JSON.stringify(profiles));
         refreshFleetProfiles();
     }

     function refreshFleetProfiles() {
         let count = 0;
         let profiles = [];
         try { profiles = JSON.parse(localStorage.getItem('aeroFleetProfiles') || '[]'); } catch (_) {}
         count = profiles.length;
         document.getElementById('fleetProfiles').textContent = `Saved profiles: ${count} (device-local only)`;
         renderFleetComparison(profiles);
     }

     function profileRms(profile) {
         if (!profile.predicted?.length || !profile.actual?.length) return null;
         const residuals = profile.actual.map(actual => {
             let nearest = profile.predicted[0];
             profile.predicted.forEach(sample => {
                 if (Math.abs(sample.t - actual.t) < Math.abs(nearest.t - actual.t)) nearest = sample;
             });
             return actual.alt - nearest.alt;
         });
         return residuals.length
             ? Math.sqrt(residuals.reduce((sum, residual) => sum + residual * residual, 0) / residuals.length)
             : null;
     }

     function profilePeak(profile) {
         if (!profile.actual?.length) return null;
         return Math.max(...profile.actual.map(sample => sample.alt));
     }

     function renderFleetComparison(profiles) {
         const target = document.getElementById('fleetComparison');
         if (!target) return;
         if (!profiles.length) {
             target.textContent = "No saved flights compared yet.";
             return;
         }
         const recent = profiles.slice(-5).reverse();
         target.innerHTML = recent.map((profile, index) => {
             const peak = profilePeak(profile);
             const rms = profileRms(profile);
             const date = profile.savedAt ? new Date(profile.savedAt).toLocaleString() : `Profile ${profiles.length - index}`;
             return `<div style="margin:4px 0;">` +
                 `<strong>${index + 1}. ${date}</strong> — ` +
                 `${profile.bodyCm ? profile.bodyCm + " cm Ø" : "dimension unavailable"}; ` +
                 `${peak === null ? "no actual altitude" : "actual peak " + peak.toFixed(1) + " m"}; ` +
                 `${rms === null ? "RMS unavailable" : "altitude RMS " + rms.toFixed(1) + " m"}` +
                 `</div>`;
         }).join("");
     }

     function clearLiveSerialSamples() {
         serialSamples = [];
         drawSerialCanvas();
         document.getElementById('serialStatus').textContent = serialPort ? "Connected — live samples cleared" : "Live samples cleared";
     }

     function exportFleetProfiles() {
         let profiles = [];
         try { profiles = JSON.parse(localStorage.getItem('aeroFleetProfiles') || '[]'); } catch (_) {}
         if (!profiles.length) {
             document.getElementById('fleetProfiles').textContent = "Saved profiles: 0 — nothing to export";
             return;
         }
         const blob = new Blob([JSON.stringify(profiles, null, 2)], { type: "application/json" });
         const url = URL.createObjectURL(blob);
         const link = document.createElement("a");
         link.href = url;
         link.download = `aero-fleet-profiles-${new Date().toISOString().slice(0, 10)}.json`;
         document.body.appendChild(link);
         link.click();
         link.remove();
         URL.revokeObjectURL(url);
     }

     async function importFleetProfiles(event) {
         const file = event.target.files && event.target.files[0];
         if (!file) return;
         try {
             const imported = JSON.parse(await file.text());
             if (!Array.isArray(imported)) throw new Error("JSON root must be an array");
             let existing = [];
             try { existing = JSON.parse(localStorage.getItem("aeroFleetProfiles") || "[]"); } catch (_) {}
             const valid = imported.filter(profile =>
                 profile && typeof profile === "object" &&
                 Number.isFinite(Number(profile.bodyCm)) &&
                 Array.isArray(profile.predicted) &&
                 Array.isArray(profile.actual)
             );
             const merged = existing.concat(valid).slice(-20);
             localStorage.setItem("aeroFleetProfiles", JSON.stringify(merged));
             document.getElementById("fleetProfiles").textContent =
                 `Saved profiles: ${merged.length} (${valid.length} imported)`;
         } catch (error) {
             document.getElementById("fleetProfiles").textContent = `Import failed: ${error.message}`;
         } finally {
             event.target.value = "";
         }
     }

     let cadThree = null;
     let cadAngle = 0.5;
     let cadDragging = false;
     let cadLastX = 0;
     let cadCutaway = false;
     let cadSpinning = false;
     let cadSpinFrame = null;
     let cadFallbackDraw = null;

     function gaussianRandom() {
         let u = 0, v = 0;
         while (u === 0) u = Math.random();
         while (v === 0) v = Math.random();
         return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
     }

     function runSixDofWindStudy() {
         const windMs = getSafeSignedNumber('illinoisWindMs', 5);
         const gustMs = getSafeSignedNumber('gustMs', 2);
         const parachuteCdA = Math.max(0.1, getSafeNumber('parachuteCdA', 1.8));
         const runs = Math.max(25, Math.min(3000, Math.round(getSafeNumber('dispersionRuns', 500))));
         const points = [];
         let sumX = 0, sumY = 0;

         for (let i = 0; i < runs; i++) {
             let x = 0, y = 0, z = 0;
             let vx = 0, vy = 0, vz = 0;
             let altitude = lastSimData ? lastSimData.maxAltM : 3500;
             const randomWind = windMs + gaussianRandom() * gustMs;
             const randomCdA = parachuteCdA * (0.9 + gaussianRandom() * 0.08);
             const mass = Math.max(0.5, getSafeNumber('dry_mass_kg', 7));
             const dt = 0.25;

             while (altitude > 0 && altitude < 100000 && points.length < 250000) {
                 const ground = Math.pow(0.5, Math.max(0, altitude) / 500);
                 const windAtAltitude = randomWind * (0.35 + 0.65 * ground);
                 const gust = gaussianRandom() * gustMs * 0.15;
                 const relVx = vx - (windAtAltitude + gust);
                 const relVy = vy;
                 const relVz = vz;
                 const speed = Math.sqrt(relVx * relVx + relVy * relVy + relVz * relVz);
                 const rho = 1.225 * Math.exp(-Math.max(0, altitude) / 8500);
                 const dragFactor = 0.5 * rho * randomCdA * speed / mass;

                 vx -= dragFactor * relVx * dt;
                 vy -= dragFactor * relVy * dt;
                 vz -= dragFactor * relVz * dt;
                 vz -= STANDARD_GRAVITY * dt;
                 x += vx * dt;
                 y += vy * dt;
                 altitude += vz * dt;
                 if (altitude < 0) altitude = 0;
                 if (!Number.isFinite(x) || !Number.isFinite(y)) break;
             }
             sumX += x;
             sumY += y;
             points.push({ x, y });
         }

         const meanX = sumX / runs;
         const meanY = sumY / runs;
         const varianceX = points.reduce((sum, p) => sum + (p.x - meanX) ** 2, 0) / runs;
         const varianceY = points.reduce((sum, p) => sum + (p.y - meanY) ** 2, 0) / runs;
         const sigmaX = Math.sqrt(varianceX);
         const sigmaY = Math.sqrt(varianceY);
         const maxRadius = points.reduce((max, p) => Math.max(max, Math.hypot(p.x - meanX, p.y - meanY)), 1);

         document.getElementById('sixDofResult').innerHTML =
             `<strong>${runs}-run conceptual dispersion:</strong> ` +
             `mean ${meanX.toFixed(1)} E / ${meanY.toFixed(1)} N m; ` +
             `1σ ${sigmaX.toFixed(1)} × ${sigmaY.toFixed(1)} m; ` +
             `max radius ${maxRadius.toFixed(1)} m. ` +
             `<span style="color:var(--amber)">Educational 6-DOF-style estimate—not a landing safety boundary.</span>`;

         const canvas = document.getElementById('sixDofCanvas');
         if (!canvas) return;
         const ctx = canvas.getContext('2d');
         const w = canvas.width, h = canvas.height;
         ctx.clearRect(0, 0, w, h);
         ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, w, h);
         ctx.strokeStyle = "rgba(148,163,184,.18)";
         for (let i = 0; i <= 8; i++) {
             const x = 30 + (w - 60) * i / 8;
             const y = 20 + (h - 40) * i / 8;
             ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, h - 20); ctx.stroke();
             ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(w - 30, y); ctx.stroke();
         }
         const scale = Math.max(10, ...points.map(p => Math.max(Math.abs(p.x - meanX), Math.abs(p.y - meanY))));
         ctx.fillStyle = "#38bdf8";
         points.forEach(p => {
             const px = w / 2 + ((p.x - meanX) / scale) * (w * 0.42);
             const py = h / 2 - ((p.y - meanY) / scale) * (h * 0.42);
             ctx.fillRect(px, py, 2, 2);
         });
         ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 2;
         ctx.beginPath(); ctx.ellipse(w / 2, h / 2, sigmaX / scale * w * 0.42, sigmaY / scale * h * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
         ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(w / 2, h / 2, 4, 0, Math.PI * 2); ctx.fill();
         ctx.fillStyle = "#94a3b8"; ctx.font = "11px monospace";
         ctx.fillText("Landing dispersion plane (1 sigma ellipse)", 12, 16);
     }

     function initInteractiveCad() {
         const canvas = document.getElementById('threeCadCanvas');
         const status = document.getElementById('threeCadStatus');
         if (!canvas) return;
         canvas.addEventListener('pointerdown', event => {
             cadDragging = true;
             cadLastX = event.clientX;
             canvas.setPointerCapture(event.pointerId);
         });
         canvas.addEventListener('pointermove', event => {
             if (!cadDragging) return;
             cadAngle += (event.clientX - cadLastX) * 0.012;
             cadLastX = event.clientX;
             redrawCadFallback();
         });
         canvas.addEventListener('pointerup', () => { cadDragging = false; });
         if (typeof THREE !== "undefined") {
             try {
                 const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
                 renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
                 renderer.setSize(canvas.clientWidth || 700, canvas.clientHeight || 280, false);
                 const scene = new THREE.Scene();
                 const camera = new THREE.PerspectiveCamera(35, canvas.width / canvas.height, 0.1, 100);
                 camera.position.set(0, 0, 13);
                 const rocket = new THREE.Group();
                 const body = new THREE.Mesh(
                     new THREE.CylinderGeometry(1.25, 1.25, 7.2, 32),
                     new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.35, roughness: 0.45 })
                 );
                 rocket.add(body);
                 const nose = new THREE.Mesh(
                     new THREE.ConeGeometry(1.25, 2.3, 32),
                     new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.25, roughness: 0.5 })
                 );
                 nose.position.y = 4.75;
                 rocket.add(nose);
                 for (let i = 0; i < 4; i++) {
                     const fin = new THREE.Mesh(
                         new THREE.BoxGeometry(2.0, 1.7, 0.08),
                         new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 })
                     );
                     fin.position.set(0, -3.4, 0);
                     fin.rotation.z = i * Math.PI / 2;
                     fin.translateX(1.15);
                     rocket.add(fin);
                 }
                 scene.add(rocket);
                 scene.add(new THREE.HemisphereLight(0xdbeafe, 0x334155, 2.2));
                 const key = new THREE.DirectionalLight(0xffffff, 2);
                 key.position.set(5, 8, 8); scene.add(key);
                 cadThree = { renderer, scene, camera, rocket };
                 status.textContent = "Drag to rotate the 3D WebGL cutaway.";
                 const animate = () => {
                     if (!cadThree) return;
                     rocket.rotation.y = cadAngle;
                     renderer.render(scene, camera);
                     requestAnimationFrame(animate);
                 };
                 animate();
             } catch (_) {
                 cadThree = null;
             }
         }
         if (!cadThree) initCadFallback(canvas, status);
     }

     function initCadFallback(canvas, status) {
         status.textContent = "Drag left or right to turn the rocket.";
         const ctx = canvas.getContext('2d');
         const draw = () => {
             const w = canvas.width, h = canvas.height;
             ctx.clearRect(0, 0, w, h);
             const sky = ctx.createLinearGradient(0, 0, 0, h);
             sky.addColorStop(0, "#111827");
             sky.addColorStop(1, "#080d16");
             ctx.fillStyle = sky;
             ctx.fillRect(0, 0, w, h);
             const cx = w / 2;
             const perspective = Math.cos(cadAngle);
             const bodyW = 72 + 12 * Math.abs(perspective);
             const top = 28, bodyTop = 88, bodyBottom = 220;
             const depth = 28 * perspective;

             ctx.strokeStyle = "rgba(56,189,248,.18)";
             ctx.lineWidth = 1;
             for (let gy = 40; gy < h; gy += 30) {
                 ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
             }
             for (let gx = 20; gx < w; gx += 70) {
                 ctx.beginPath(); ctx.moveTo(gx, 18); ctx.lineTo(gx, h - 18); ctx.stroke();
             }
             ctx.setLineDash([5, 5]);
             ctx.beginPath(); ctx.moveTo(cx, 18); ctx.lineTo(cx, h - 18); ctx.stroke();
             ctx.setLineDash([]);

             ctx.fillStyle = "rgba(56,189,248,.10)";
             ctx.beginPath();
             ctx.ellipse(cx, h - 24, 92 + 18 * Math.abs(perspective), 12, 0, 0, Math.PI * 2);
             ctx.fill();

             const bodyGradient = ctx.createLinearGradient(cx - bodyW, 0, cx + bodyW, 0);
             bodyGradient.addColorStop(0, "#526176");
             bodyGradient.addColorStop(0.32, "#aebbd0");
             bodyGradient.addColorStop(0.58, "#eef4fb");
             bodyGradient.addColorStop(0.82, "#7b899e");
             bodyGradient.addColorStop(1, "#3e4a5b");

             ctx.save();
             ctx.translate(depth * 0.18, 0);
             ctx.fillStyle = bodyGradient;
             ctx.strokeStyle = "#62baf5";
             ctx.lineWidth = 2;
             ctx.beginPath();
             ctx.moveTo(cx - bodyW * 0.48, bodyTop);
             ctx.quadraticCurveTo(cx - bodyW * 0.43, top + 20, cx, top);
             ctx.quadraticCurveTo(cx + bodyW * 0.43, top + 20, cx + bodyW * 0.48, bodyTop);
             ctx.lineTo(cx + bodyW * 0.48, bodyBottom);
             ctx.lineTo(cx - bodyW * 0.48, bodyBottom);
             ctx.closePath(); ctx.fill(); ctx.stroke();

             ctx.fillStyle = "#38bdf8";
             ctx.beginPath();
             ctx.moveTo(cx - bodyW * 0.48, bodyTop);
             ctx.quadraticCurveTo(cx - bodyW * 0.38, top + 18, cx, top);
             ctx.quadraticCurveTo(cx - bodyW * 0.05, top + 40, cx - bodyW * 0.48, bodyTop);
             ctx.fill();

             if (cadCutaway) {
                 ctx.fillStyle = "#111827";
                 ctx.fillRect(cx - bodyW * 0.10, bodyTop + 5, bodyW * 0.54, bodyBottom - bodyTop - 10);
                 ctx.fillStyle = "#a78bfa";
                 ctx.fillRect(cx - bodyW * 0.02, bodyTop + 24, bodyW * 0.38, 42);
                 ctx.strokeStyle = "#c4b5fd";
                 ctx.strokeRect(cx - bodyW * 0.02, bodyTop + 24, bodyW * 0.38, 42);
                 ctx.fillStyle = "#2dd4bf";
                 ctx.fillRect(cx - bodyW * 0.02, bodyTop + 82, bodyW * 0.38, 88);
                 ctx.strokeStyle = "#99f6e4";
                 ctx.strokeRect(cx - bodyW * 0.02, bodyTop + 82, bodyW * 0.38, 88);
                 ctx.fillStyle = "#f97316";
                 ctx.fillRect(cx - bodyW * 0.02, bodyBottom - 34, bodyW * 0.38, 24);
                 ctx.strokeStyle = "#fdba74";
                 ctx.strokeRect(cx - bodyW * 0.02, bodyBottom - 34, bodyW * 0.38, 24);

                 ctx.font = "700 9px monospace";
                 ctx.textAlign = "left";
                 ctx.fillStyle = "#ddd6fe"; ctx.fillText("FLIGHT BAY", cx + bodyW * 0.44, bodyTop + 48);
                 ctx.fillStyle = "#99f6e4"; ctx.fillText("AIRFRAME", cx + bodyW * 0.44, bodyTop + 128);
                 ctx.fillStyle = "#fdba74"; ctx.fillText("MOTOR", cx + bodyW * 0.44, bodyBottom - 18);
             }

             ctx.fillStyle = "#f97316";
             ctx.strokeStyle = "#fdba74";
             ctx.lineWidth = 1.5;
             ctx.beginPath();
             ctx.moveTo(cx - bodyW * 0.48, 178);
             ctx.lineTo(cx - bodyW * 0.48 - 50 - 8 * Math.abs(perspective), 224);
             ctx.lineTo(cx - bodyW * 0.18, 215);
             ctx.closePath(); ctx.fill(); ctx.stroke();
             ctx.beginPath();
             ctx.moveTo(cx + bodyW * 0.48, 178);
             ctx.lineTo(cx + bodyW * 0.48 + 50 + 8 * Math.abs(perspective), 224);
             ctx.lineTo(cx + bodyW * 0.18, 215);
             ctx.closePath(); ctx.fill(); ctx.stroke();
             ctx.fillStyle = "#64748b";
             ctx.fillRect(cx - bodyW * 0.52, bodyBottom - 2, bodyW * 1.04, 8);
             ctx.restore();

             ctx.fillStyle = "#94a3b8";
             ctx.font = "700 10px monospace";
             ctx.textAlign = "left";
             ctx.fillText(`VIEW ${((cadAngle * 180 / Math.PI) % 360 + 360) % 360 | 0}°`, 12, 18);
             ctx.textAlign = "right";
             ctx.fillText(cadCutaway ? "CUTAWAY OPEN" : "OUTSIDE VIEW", w - 12, 18);

             const viewLabel = document.getElementById('cadViewLabel');
             if (viewLabel) viewLabel.textContent = cadCutaway ? "Cutaway view" : "Outside view";
             const cutButton = document.getElementById('cadCutawayButton');
             if (cutButton) cutButton.textContent = cadCutaway ? "Close cutaway" : "Open cutaway";
         };
         draw();
         cadFallbackDraw = draw;
     }

     function redrawCadFallback() {
         if (cadFallbackDraw) cadFallbackDraw();
     }

     function rotateCad(amount) {
         cadAngle += amount;
         redrawCadFallback();
         const status = document.getElementById('threeCadStatus');
         if (status) status.textContent = "Rocket view turned.";
     }

     function toggleCadCutaway() {
         cadCutaway = !cadCutaway;
         redrawCadFallback();
         const status = document.getElementById('threeCadStatus');
         if (status) status.textContent = cadCutaway
             ? "Cutaway open: nose, flight bay, airframe, motor, and fins."
             : "Outside view: the main shell is shown.";
     }

     function toggleCadSpin() {
         cadSpinning = !cadSpinning;
         const button = document.getElementById('cadSpinButton');
         if (button) button.textContent = cadSpinning ? "Stop spin" : "Spin view";
         if (!cadSpinning) {
             if (cadSpinFrame) cancelAnimationFrame(cadSpinFrame);
             cadSpinFrame = null;
             return;
         }
         const spin = () => {
             if (!cadSpinning) return;
             cadAngle += 0.018;
             redrawCadFallback();
             cadSpinFrame = requestAnimationFrame(spin);
         };
         cadSpinFrame = requestAnimationFrame(spin);
     }


    function detectPropellantKey() {
        const h = getSafeNumber('hydrogen_atoms', 0);
        const c = getSafeNumber('carbon_atoms', 0);
        const o = getSafeNumber('oxygen_atoms', 0);
        const n2 = getSafeNumber('nitrogen_gas', 0);
        if ((h + c + o) === 0 && n2 > 0) return "COLD_GAS_N2";
        if (c === 0 && h > 0 && o > 0) return "HYDROLOX";
        if (c > 0 && h > 0 && o > 0) return (c / Math.max(h, 0.1)) >= 0.32 ? "ETHALOX" : "METHALOX";
        return "COLD_GAS_N2";
    }

    function applyPreset(type) {
        if (isStudentSafeMode() && type !== "COLD_GAS_N2") {
            setEngineeringMode("PRO");
        }
        const presets = {
            HYDROLOX: { h: 8, c: 0, o: 4, n2: 0, h2o: 0, co2: 0, pc: 2.5 },
            METHALOX: { h: 8, c: 2, o: 8, n2: 0, h2o: 0, co2: 0, pc: 3.5 },
            ETHALOX: { h: 6, c: 2, o: 7, n2: 0, h2o: 0, co2: 0, pc: 2.0 },
            COLD_GAS_N2: { h: 0, c: 0, o: 0, n2: 10, h2o: 0, co2: 0, pc: 1.5 }
        };
        const p = presets[type];
        if (!p) return;
        const banner = document.getElementById('optSummaryBanner');
        if (banner) banner.style.display = 'none';
        document.getElementById('hydrogen_atoms').value = p.h;
        document.getElementById('carbon_atoms').value = p.c;
        document.getElementById('oxygen_atoms').value = p.o;
        document.getElementById('nitrogen_gas').value = p.n2;
        document.getElementById('water_vapor').value = p.h2o;
        document.getElementById('co2_gas').value = p.co2;
        document.getElementById('chamber_pressure_mpa').value = p.pc;
        runSimulation();
    }

    function simulateFastApogee(profile, pcMpa, throatMm, wetKg, dryKg, bodyCm) {
        const pcPa = pcMpa * 1e6;
        const throatArea = Math.PI * Math.pow((throatMm / 2000), 2);
        const rSpec = UNIVERSAL_GAS_CONSTANT / profile.mw_gas;
        const g = profile.gamma;
        const exp = (g + 1) / (2 * (g - 1));
        const gammaFactor = Math.sqrt(g / rSpec) * Math.pow((g + 1) / 2, -exp);
        const mdot = (throatArea * pcPa / Math.sqrt(profile.tc)) * gammaFactor;
        const ve = 0.92 * Math.sqrt(((2 * g) / (g - 1)) * rSpec * profile.tc);
        const thrust = mdot * ve;
        const twr = thrust / (wetKg * STANDARD_GRAVITY);
        if (twr < 1.4) return { valid: false, twr, apogeeKm: 0 };

        const burnTime = (wetKg - dryKg) / Math.max(mdot, 1e-4);
        const refArea = Math.PI * Math.pow((bodyCm / 200), 2);
        const dt = 0.05;
        let t = 0, alt = 0, vel = 0, mass = wetKg, maxAlt = 0;

        while (t < 1800) {
            const burning = t < burnTime && mass > dryKg;
            const rho = AIR_DENSITY_SL * Math.exp(-Math.max(0, alt) / 8500);
            const drag = 0.5 * rho * vel * Math.abs(vel) * 0.42 * refArea;
            const accel = ((burning ? thrust : 0) - mass * STANDARD_GRAVITY - drag) / mass;
            vel += accel * dt;
            alt += vel * dt;
            if (burning) mass = Math.max(dryKg, mass - mdot * dt);
            t += dt;
            if (alt > maxAlt) maxAlt = alt;
            if (alt <= 0 && t > 0.5) break;
        }
        return { valid: true, twr, apogeeKm: maxAlt / 1000 };
    }
    function autoOptimizeRocket() {
        const t0 = performance.now();
        const propKey = detectPropellantKey();
        const studentMode = isStudentSafeMode();
        const profile = studentMode ? STUDENT_SOLID_MOTOR_PROFILE : PROPELLANT_CLASSES[propKey];
        if (studentMode) {
            const fixedScale = VEHICLE_SCALES.IS_4FT;
            document.getElementById('chamber_pressure_mpa').value = "2.5";
            document.getElementById('throat_diameter_mm').value = fixedScale.throatMm.toFixed(1);
            document.getElementById('liftoff_mass_kg').value = fixedScale.wetKg.toFixed(1);
            document.getElementById('dry_mass_kg').value = fixedScale.dryKg.toFixed(1);
            document.getElementById('body_diameter_cm').value = fixedScale.bodyCm.toFixed(1);
            document.getElementById('target_altitude_km').value = fixedScale.targetKm.toFixed(1);
            const banner = document.getElementById('optSummaryBanner');
            if (banner) {
                banner.style.display = "block";
                banner.style.borderColor = "var(--emerald)";
                banner.innerHTML = "<strong>🎓 Student 4-Foot Build Locked:</strong> Safe mode uses the fixed 11.5 kg wet / 5.5 kg dry low-cost configuration. Liquid propellants and industrial vehicle classes remain unavailable.";
            }
            runSimulation();
            return;
        }
        const targetKm = studentMode ? 3.5 : Math.max(0.1, getSafeNumber('target_altitude_km', 5.0));
        const dryKg = studentMode ? 5.5 : Math.max(0.2, getSafeNumber('dry_mass_kg', 7.0));
        const bodyCm = studentMode ? 10.2 : Math.max(2.0, getSafeNumber('body_diameter_cm', 14.0));

        if (propKey === "HYDROLOX") {
            document.getElementById('hydrogen_atoms').value = 8;
            document.getElementById('carbon_atoms').value = 0;
            document.getElementById('oxygen_atoms').value = 4;
        } else if (propKey === "METHALOX") {
            document.getElementById('hydrogen_atoms').value = 8;
            document.getElementById('carbon_atoms').value = 2;
            document.getElementById('oxygen_atoms').value = 8;
        } else if (propKey === "ETHALOX") {
            document.getElementById('hydrogen_atoms').value = 6;
            document.getElementById('carbon_atoms').value = 2;
            document.getElementById('oxygen_atoms').value = 7;
        }
        document.getElementById('water_vapor').value = 0;
        document.getElementById('co2_gas').value = 0;
        document.getElementById('protons').value = 12;
        document.getElementById('electrons').value = 12;

        let best = null;
        let evalCount = 0;

        for (let pc = 1.0; pc <= (studentMode ? 5.0 : 15.0); pc += 0.5) {
            for (let throat = 6.0; throat <= (studentMode ? 16.0 : 60.0); throat += 2.0) {
                for (let mult = 1.25; mult <= (studentMode ? 2.09 : 12.0); mult += 0.25) {
                    evalCount++;
                    const wetKg = +(dryKg * mult).toFixed(2);
                    const res = simulateFastApogee(profile, pc, throat, wetKg, dryKg, bodyCm);
                    if (res.valid && res.apogeeKm >= targetKm) {
                        if (!best || wetKg < best.wetKg || (wetKg === best.wetKg && res.apogeeKm < best.apogeeKm)) {
                            best = { pc, throat, wetKg, twr: res.twr, apogeeKm: res.apogeeKm };
                        }
                        break;
                    }
                }
            }
        }

        const banner = document.getElementById('optSummaryBanner');
        const elapsed = (performance.now() - t0).toFixed(1);

        if (best) {
            document.getElementById('chamber_pressure_mpa').value = best.pc.toFixed(1);
            document.getElementById('throat_diameter_mm').value = best.throat.toFixed(1);
            document.getElementById('liftoff_mass_kg').value = best.wetKg.toFixed(1);
            if (banner) {
                banner.style.display = "block";
                banner.style.borderColor = "var(--emerald)";
                banner.innerHTML = `<strong>⚡ MDO Optimization Complete (${evalCount.toLocaleString()} designs evaluated in ${elapsed} ms):</strong> Found lightest safe <strong>${profile.name}</strong> vehicle at <strong>${best.wetKg.toFixed(1)} kg</strong> wet mass (Pc = <strong>${best.pc.toFixed(1)} MPa</strong>, Throat = <strong>${best.throat.toFixed(1)} mm</strong>, Liftoff TWR = <strong>${best.twr.toFixed(2)}</strong>) reaching <strong>${best.apogeeKm.toFixed(2)} km</strong>.`;
            }
        } else if (banner) {
            banner.style.display = "block";
            banner.style.borderColor = "var(--amber)";
            banner.innerHTML = `<strong>⚠️ Optimization Limit Reached (${evalCount.toLocaleString()} designs checked):</strong> Target apogee of <strong>${targetKm} km</strong> exceeds single-stage limits for <strong>${profile.name}</strong> with current dry mass (${dryKg} kg). Try lowering Dry Mass or selecting Hydrolox.`;
        }

        runSimulation();
    }

    function loadPresentationDemo() {
        if (isStudentSafeMode()) setEngineeringMode("PRO");
        applyPreset('METHALOX');
        document.getElementById('dry_mass_kg').value = 8.0;
        document.getElementById('body_diameter_cm').value = 15.0;
        document.getElementById('target_altitude_km').value = 35.0;
        const refBox = document.querySelector('details.physics-ref');
        if (refBox) refBox.open = true;
        autoOptimizeRocket();
        const banner = document.getElementById('optSummaryBanner');
        if (banner) {
            banner.style.display = "block";
            banner.style.borderColor = "#8b5cf6";
            banner.innerHTML = `<strong>🎯 PRESENTATION DEMO LOADED:</strong> Configured a high-altitude <strong>Methalox (CH₄/O₂)</strong> sounding rocket targeting <strong>35.0 km</strong>, auto-optimized mass &amp; chamber pressure, and expanded the NASA Physics Reference below!`;
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function runSimulation() {
        const hydrogen_atoms = getSafeNumber('hydrogen_atoms', 0);
        const carbon_atoms = getSafeNumber('carbon_atoms', 0);
        const oxygen_atoms = getSafeNumber('oxygen_atoms', 0);
        const nitrogen_gas = getSafeNumber('nitrogen_gas', 0);
        const water_vapor = getSafeNumber('water_vapor', 0);
        const co2_gas = getSafeNumber('co2_gas', 0);
        const protons = getSafeNumber('protons', 0);
        const electrons = getSafeNumber('electrons', 0);

        const chamber_pressure_mpa = Math.max(0.1, getSafeNumber('chamber_pressure_mpa', 2.5));
        const throat_diameter_mm = Math.max(2.0, getSafeNumber('throat_diameter_mm', 16.0));
        const liftoff_mass_kg = Math.max(0.5, getSafeNumber('liftoff_mass_kg', 18.0));
        const dry_mass_kg = Math.max(0.2, getSafeNumber('dry_mass_kg', 7.0));
        const body_diameter_cm = Math.max(2.0, getSafeNumber('body_diameter_cm', 14.0));
        const target_altitude_km = Math.max(0.1, getSafeNumber('target_altitude_km', 5.0));
        const measured_cg_cm = getSafeNumber('measured_cg_cm', 72.0);
        const estimated_cp_cm = getSafeNumber('estimated_cp_cm', 82.0);
        const launch_rail_m = Math.max(0.5, getSafeNumber('launch_rail_m', 3.05));

        const diagnostics = [];
        const total_reactive = hydrogen_atoms + carbon_atoms + oxygen_atoms;
        const inert_load = water_vapor + co2_gas;
        let prop_key = "COLD_GAS_N2";

        if (total_reactive === 0 && nitrogen_gas > 0) {
            prop_key = "COLD_GAS_N2";
        } else if (carbon_atoms === 0 && hydrogen_atoms > 0 && oxygen_atoms > 0) {
            prop_key = "HYDROLOX";
        } else if (carbon_atoms > 0 && hydrogen_atoms > 0 && oxygen_atoms > 0) {
            const c_to_h = carbon_atoms / Math.max(hydrogen_atoms, 0.1);
            prop_key = c_to_h >= 0.32 ? "ETHALOX" : "METHALOX";
        } else {
            prop_key = "COLD_GAS_N2";
            diagnostics.push({
                flaw: "INCOMPLETE REACTION PAIR: Missing fuel or oxidizer elements; defaulting to Cold-Gas N₂ simulation.",
                remedy: "Provide both fuel elements (Hydrogen/Carbon) and Oxygen (O) to simulate chemical combustion."
            });
        }

       const studentMode = isStudentSafeMode();
        if (studentMode && diagnostics.length > 0 && diagnostics[0].flaw.startsWith("INCOMPLETE REACTION PAIR")) {
            diagnostics.shift();
        }
        const profile = studentMode ? STUDENT_SOLID_MOTOR_PROFILE : PROPELLANT_CLASSES[prop_key];
        document.getElementById('resPropClass').textContent = profile.name;
        const cleanScoreAdjusted = Math.max(0, Math.round(profile.cleanliness_score - (studentMode ? 0 : co2_gas * 4)));
        document.getElementById('resCleanScore').textContent = `${cleanScoreAdjusted} / 100`;
        document.getElementById('resEmissions').textContent = profile.emissions;
        document.getElementById('resCitation').textContent = profile.citation;

        const hazardList = document.getElementById('hazardList');
        hazardList.innerHTML = "";
        profile.hazards.forEach(h => {
            const li = document.createElement('li');
            li.textContent = h;
            li.style.marginBottom = "4px";
            hazardList.appendChild(li);
        });

        if (dry_mass_kg >= liftoff_mass_kg) {
            setStatus("sc-Fail", "MASS ERROR", "Dry Mass must be strictly less than Wet Liftoff Mass!", "Increase Wet Liftoff Mass or lower Dry Airframe Mass to load propellant.");
            clearFlightMetrics();
            drawTrajectory([{ t: 0, alt: 0 }], target_altitude_km * 1000, 0);
            return;
        }

        const netCharge = Math.round(protons - electrons);
        if (!studentMode && Math.abs(netCharge) > 0) {
            const sign = netCharge > 0 ? `+${netCharge}` : `${netCharge}`;
            diagnostics.push({
                flaw: `IONIZATION NOTICE: Net electric charge detected (${sign}e). Standard propellants require charge-neutral molecules.`,
                remedy: "Balance Protons and Electrons to maintain neutral molecular stability."
            });
        }

        const dilution_ratio = studentMode ? 0 : (inert_load / Math.max(total_reactive + inert_load + nitrogen_gas, 1.0));
        let efficiency_factor = Math.max(0.45, 1.0 - (dilution_ratio * 0.65));
        if (!studentMode && dilution_ratio > 0.15) {
            diagnostics.push({
                flaw: `THERMAL DILUTION: High inert gas fraction (${(dilution_ratio * 100).toFixed(1)}%) quenches chamber temperature and reduces Isp.`,
                remedy: "Reduce Water Vapor (H₂O) and Carbon Dioxide (CO₂) contaminants in the feed mixture."
            });
        }

        if (!studentMode && prop_key !== "COLD_GAS_N2") {
            const required_o = (0.5 * hydrogen_atoms) + (2.0 * carbon_atoms);
            const of_balance = oxygen_atoms / Math.max(required_o, 0.1);
            if (of_balance < 0.55) {
                diagnostics.push({
                    flaw: "FUEL-RICH MIXTURE: Insufficient Oxygen causes incomplete combustion and unburned fuel.",
                    remedy: "Increase Oxygen (O) input toward stoichiometric balance."
                });
                efficiency_factor *= 0.85;
            } else if (of_balance > 1.65) {
                diagnostics.push({
                    flaw: "OXIDIZER-RICH WARNING: Excess hot oxygen accelerates chamber wall oxidation.",
                    remedy: "Reduce excess Oxygen (O) to prevent thermal wall erosion."
                });
                efficiency_factor *= 0.90;
            }
        }

        const pc_pa = chamber_pressure_mpa * 1000000.0;
        const throat_radius_m = (throat_diameter_mm / 2.0) / 1000.0;
        const throat_area_m2 = Math.PI * (throat_radius_m ** 2);

        const gamma = profile.gamma;
        const tc = profile.tc * efficiency_factor;
        const r_spec = UNIVERSAL_GAS_CONSTANT / profile.mw_gas;

        const exponent = (gamma + 1.0) / (2.0 * (gamma - 1.0));
        const choking_factor = Math.sqrt(gamma / r_spec) * Math.pow((gamma + 1.0) / 2.0, -exponent);
        const mass_flow_rate = (throat_area_m2 * pc_pa / Math.sqrt(tc)) * choking_factor;

        const effective_ve = 0.92 * Math.sqrt(((2.0 * gamma) / (gamma - 1.0)) * r_spec * tc);
        const isp_seconds = effective_ve / STANDARD_GRAVITY;
        const thrust_n = mass_flow_rate * effective_ve;

        const liftoff_weight_n = liftoff_mass_kg * STANDARD_GRAVITY;
        const twr = thrust_n / liftoff_weight_n;
        const propellant_mass_kg = liftoff_mass_kg - dry_mass_kg;
        if (studentMode) {
            document.getElementById('resPropClass').textContent = `${profile.name} — Motor selection is not modeled; use certified manufacturer data and mentor guidance.`;
        }
        const burn_time_s = propellant_mass_kg / Math.max(mass_flow_rate, 0.0001);
        const delta_v = effective_ve * Math.log(liftoff_mass_kg / dry_mass_kg);

        if (twr < 1.2) {
            diagnostics.push({
                flaw: `LOW THRUST-TO-WEIGHT (${twr.toFixed(2)}): Rocket cannot safely clear the launch rail (TWR < 1.2 required).`,
                remedy: "Increase Chamber Pressure, widen Nozzle Throat Diameter, or reduce Wet Liftoff Mass."
            });
        }

        const body_radius_m = (body_diameter_cm / 2.0) / 100.0;
        const ref_area_m2 = Math.PI * (body_radius_m ** 2);
        const cd = 0.42;
        const dt = 0.05;
        let t = 0, alt = 0, vel = 0, mass = liftoff_mass_kg;
        let maxAlt = 0, maxVel = 0;
        let railExitVelocity = null;
        const trajectoryPoints = [{ t: 0, alt: 0 }];

        if (twr > 1.0) {
            while (t < 1800) {
                const isBurning = t < burn_time_s && mass > dry_mass_kg;
                const currentThrust = isBurning ? thrust_n : 0;
                const airDensity = AIR_DENSITY_SL * Math.exp(-Math.max(0, alt) / 8500.0);
                const drag = 0.5 * airDensity * (vel * Math.abs(vel)) * cd * ref_area_m2;
                const gravityForce = mass * STANDARD_GRAVITY;

                const netForce = currentThrust - gravityForce - drag;
                const accel = netForce / mass;

                vel += accel * dt;
                alt += vel * dt;
                if (railExitVelocity === null && alt >= launch_rail_m && vel > 0) {
                    railExitVelocity = vel;
                }

                if (isBurning) mass = Math.max(dry_mass_kg, mass - mass_flow_rate * dt);
                t += dt;

                if (alt > maxAlt) maxAlt = alt;
                if (vel > maxVel) maxVel = vel;

                if (Math.round(t / dt) % 4 === 0) trajectoryPoints.push({ t, alt: Math.max(0, alt) });
                if (alt <= 0 && t > 0.5) {
                    trajectoryPoints.push({ t, alt: 0 });
                    break;
                }
            }
        }

        const apogee_km = maxAlt / 1000.0;

        if (twr < 1.0) {
            setStatus("sc-Fail", "NO LIFTOFF", `Insufficient Thrust (TWR = ${twr.toFixed(2)}) — Rocket Remains on Pad`, "Thrust must exceed vehicle weight (TWR > 1.0) to lift off.");
        } else if (diagnostics.length > 0) {
            setStatus("sc-Warn", "FLIGHT ADVISORY", `${profile.name} — Active with ${diagnostics.length} Engineering Notice(s)`, "Review diagnostics below to optimize combustion efficiency and safety.");
        } else {
            setStatus("sc-Pass", "NOMINAL FLIGHT", `${profile.name} — Optimal Stoichiometric & Flight Envelope`, "All thermochemical, charge, and thrust-to-weight checks passed.");
        }

        document.getElementById('resTc').textContent = `${tc.toFixed(0)} K`;
        document.getElementById('resIsp').textContent = `${isp_seconds.toFixed(1)} s`;
        document.getElementById('resVe').textContent = `${effective_ve.toFixed(0)} m/s`;
        document.getElementById('resMdot').textContent = `${mass_flow_rate.toFixed(3)} kg/s`;
        document.getElementById('resThrust').textContent = `${thrust_n.toFixed(1)} N`;

        document.getElementById('resTwr').textContent = `${twr.toFixed(2)} : 1`;
        document.getElementById('resBurnTime').textContent = `${burn_time_s.toFixed(2)} s`;
        document.getElementById('resDeltaV').textContent = `${delta_v.toFixed(0)} m/s`;
        document.getElementById('resApogee').textContent = `${apogee_km.toFixed(2)} km`;
        document.getElementById('resMaxVel').textContent = `${maxVel.toFixed(1)} m/s`;
        document.getElementById('resRailExit').textContent = railExitVelocity === null
            ? `Not reached (${launch_rail_m.toFixed(2)} m)`
            : `${railExitVelocity.toFixed(1)} m/s at ${launch_rail_m.toFixed(2)} m`;

        const stabilityMarginCalibers = (estimated_cp_cm - measured_cg_cm) / body_diameter_cm;
        document.getElementById('resStability').textContent =
            `${stabilityMarginCalibers.toFixed(2)} calibers (${measured_cg_cm.toFixed(1)} cm CG / ${estimated_cp_cm.toFixed(1)} cm CP)`;

        if (stabilityMarginCalibers < 1.5) {
            diagnostics.push({
                flaw: `STABILITY MARGIN LOW (${stabilityMarginCalibers.toFixed(2)} calibers): CG is not enough forward of CP (target: 1.5–2.0 calibers).`,
                remedy: "Move mass forward, verify measured CG/CP, and obtain mentor/RSO review before flight."
            });
        } else if (stabilityMarginCalibers > 2.5) {
            diagnostics.push({
                flaw: `STABILITY MARGIN HIGH (${stabilityMarginCalibers.toFixed(2)} calibers): Excessively forward CG may increase weathercocking sensitivity.`,
                remedy: "Recheck CG/CP measurements and consider a balanced mass placement within the 1.5–2.0 caliber target."
            });
        }

        const targetBadge = document.getElementById('targetStatusBadge');
        if (apogee_km >= target_altitude_km) {
            targetBadge.textContent = `TARGET REACHED (${apogee_km.toFixed(2)} / ${target_altitude_km} km)`;
            targetBadge.style.color = "var(--emerald)";
            targetBadge.style.borderColor = "var(--emerald)";
        } else {
            targetBadge.textContent = `BELOW TARGET (${apogee_km.toFixed(2)} / ${target_altitude_km} km)`;
            targetBadge.style.color = "var(--amber)";
            targetBadge.style.borderColor = "var(--amber)";
        }

        const diagBox = document.getElementById('diagBox');
        const diagList = document.getElementById('diagList');
        diagList.innerHTML = "";
        if (diagnostics.length > 0) {
            diagBox.style.display = "block";
            diagnostics.forEach(d => {
                const li = document.createElement('li');
                li.innerHTML = `<strong>${d.flaw}</strong><br><span style="color: var(--text-silver);">→ Remedy: ${d.remedy}</span>`;
                li.style.marginBottom = "8px";
                diagList.appendChild(li);
            });
        } else {
            diagBox.style.display = "none";
        }

        drawTrajectory(trajectoryPoints, target_altitude_km * 1000, maxAlt);
        evaluateEngineeringStrengths({
            prop_key, profile, cleanScoreAdjusted, netCharge,
            hydrogen_atoms, carbon_atoms, oxygen_atoms,
            twr, apogee_km, target_altitude_km,
            liftoff_mass_kg, dry_mass_kg, dilution_ratio
        });
        updateComplexRocketDesign(tc, chamber_pressure_mpa, dry_mass_kg, body_diameter_cm, prop_key);

         startRocketAnimation(trajectoryPoints, burn_time_s, maxAlt, prop_key);
    }

    function clearFlightMetrics() {
        ['resTc', 'resIsp', 'resVe', 'resMdot', 'resThrust', 'resTwr', 'resBurnTime', 'resDeltaV', 'resApogee', 'resMaxVel'].forEach(id => {
            document.getElementById(id).textContent = "-";
        });
        document.getElementById('diagBox').style.display = "none";
         const sb = document.getElementById('strengthBox'); if (sb) sb.style.display = "none";
    }

    function setStatus(badgeClass, badgeText, headline, sub) {
        const badge = document.getElementById('statusBadge');
        badge.className = `score-circle ${badgeClass}`;
        badge.textContent = badgeText;
        document.getElementById('statusHeadline').textContent = headline;
        document.getElementById('statusSub').textContent = sub;
    }

  function drawTrajectory(points, targetAltM, maxAltM) {
        const canvas = document.getElementById('trajectoryCanvas');
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const padLeft = 75, padRight = 25, padTop = 25, padBottom = 35;
        const plotW = w - padLeft - padRight;
        const plotH = h - padTop - padBottom;

        const maxTime = points.length > 1 ? points[points.length - 1].t : 10;
        const ceilingAlt = Math.max(maxAltM, targetAltM, 100) * 1.15;

        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 1;
        ctx.font = "12px monospace";
        ctx.fillStyle = "#94a3b8";

        for (let i = 0; i <= 4; i++) {
            const y = padTop + (plotH * i) / 4;
            const altLabel = ((ceilingAlt * (4 - i)) / 4 / 1000).toFixed(2) + " km";
            ctx.beginPath();
            ctx.moveTo(padLeft, y);
            ctx.lineTo(w - padRight, y);
            ctx.stroke();
            ctx.fillText(altLabel, 8, y + 4);
        }

        const rawTargetY = padTop + plotH - (targetAltM / ceilingAlt) * plotH;
        const targetY = Math.max(padTop, Math.min(padTop + plotH, rawTargetY));
        ctx.save();
        ctx.strokeStyle = "#f97316";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padLeft, targetY);
        ctx.lineTo(w - padRight, targetY);
        ctx.stroke();
        ctx.fillStyle = "#f97316";
        ctx.fillText(`Target: ${(targetAltM / 1000).toFixed(1)} km`, w - padRight - 140, Math.max(padTop + 14, targetY - 6));
        ctx.restore();

        if (points.length > 1) {
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 3;
            ctx.beginPath();
            points.forEach((pt, idx) => {
                const x = padLeft + (pt.t / maxTime) * plotW;
                const y = padTop + plotH - (pt.alt / ceilingAlt) * plotH;
                if (idx === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.stroke();
        }

        ctx.fillStyle = "#94a3b8";
        ctx.fillText("0s", padLeft, h - 10);
        ctx.fillText(`${(maxTime / 2).toFixed(0)}s`, padLeft + plotW / 2 - 12, h - 10);
        ctx.fillText(`${maxTime.toFixed(0)}s`, w - padRight - 35, h - 10);
    }

    let simulationTimer;
    document.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', () => {
            const banner = document.getElementById('optSummaryBanner');
            if (banner) banner.style.display = 'none';
            clearTimeout(simulationTimer);
            simulationTimer = setTimeout(runSimulation, 200);
        });
    });

   let animFrameId = null;
    let lastSimData = null;

    function startRocketAnimation(points, burnTimeS, maxAltM, propKey) {
        if (animFrameId) cancelAnimationFrame(animFrameId);
        lastSimData = { points, burnTimeS, maxAltM, propKey };
        drawPostFlightOverlay(points);
        const canvas = document.getElementById('rocketAnimCanvas');
        if (!canvas || points.length < 2) return;
        const ctx = canvas.getContext('2d');
        const totalFlightTime = points[points.length - 1].t;
        const animDurationMs = Math.min(11000, Math.max(4500, totalFlightTime * 55));
        const startTime = performance.now();

        function renderFrame(now) {
            const elapsed = now - startTime;
            const progress = Math.min(1, elapsed / animDurationMs);
            const simTime = progress * totalFlightTime;

            let idx = 0;
            while (idx < points.length - 2 && points[idx + 1].t < simTime) idx++;
            const p1 = points[idx];
            const p2 = points[idx + 1] || p1;
            const segFrac = p2.t > p1.t ? (simTime - p1.t) / (p2.t - p1.t) : 0;
            const curAlt = p1.alt + (p2.alt - p1.alt) * segFrac;
            const curVel = p2.t > p1.t ? (p2.alt - p1.alt) / (p2.t - p1.t) : 0;

            const w = canvas.width, h = canvas.height;
            const skyRatio = Math.min(1, curAlt / Math.max(maxAltM, 1000));
            const grad = ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, skyRatio > 0.5 ? "#020617" : "#0f172a");
            grad.addColorStop(1, "#1e293b");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);

            ctx.fillStyle = "rgba(248, 250, 252, 0.55)";
            for (let s = 0; s < 14; s++) {
                const sx = (s * 47 + 19) % w;
                const sy = (s * 31 + 11) % (h - 50);
                ctx.fillRect(sx, sy, 1.5, 1.5);
            }

            const groundY = h - 26;
            const topPad = 36;
            const ceiling = Math.max(maxAltM * 1.15, 500);
            const rocketY = groundY - (curAlt / ceiling) * (groundY - topPad);
            const centerX = w / 2;

            ctx.fillStyle = "#334155";
            ctx.fillRect(0, groundY, w, 26);
            ctx.fillStyle = "#64748b";
            ctx.fillRect(centerX - 24, groundY - 4, 48, 4);

            const isBurning = simTime <= burnTimeS && progress < 0.98 && maxAltM > 5;
            const crashed = progress >= 0.99 && maxAltM > 5;

            if (crashed) {
                for (let p = 0; p < 16; p++) {
                    const angle = (Math.PI * p) / 15;
                    const dist = 10 + (p % 4) * 9;
                    ctx.fillStyle = p % 2 === 0 ? "#f97316" : "#94a3b8";
                    ctx.beginPath();
                    ctx.arc(centerX + Math.cos(angle) * dist * 1.4, groundY - Math.sin(angle) * dist, 4 + (p % 3), 0, Math.PI * 2);
                    ctx.fill();
                }
            } else {
                ctx.save();
                const shakeX = isBurning ? (Math.random() - 0.5) * 2.2 : 0;
                ctx.translate(centerX + shakeX, rocketY);
                const pitchAngle = curVel < -5 ? Math.min(Math.PI * 0.85, Math.abs(curVel) / 180) : 0;
                ctx.rotate(pitchAngle);

                if (isBurning) {
                    const flameLen = 22 + Math.random() * 14;
                    const fGrad = ctx.createLinearGradient(0, 6, 0, 6 + flameLen);
                    fGrad.addColorStop(0, "#ffffff");
                    fGrad.addColorStop(0.4, propKey === "HYDROLOX" ? "#38bdf8" : propKey === "COLD_GAS_N2" ? "#cbd5e1" : "#f97316");
                    fGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
                    ctx.fillStyle = fGrad;
                    ctx.beginPath();
                    ctx.moveTo(-5, 6);
                    ctx.lineTo(0, 6 + flameLen);
                    ctx.lineTo(5, 6);
                    ctx.closePath();
                    ctx.fill();
                }

                ctx.fillStyle = "#ef4444";
                ctx.beginPath();
                ctx.moveTo(-6, 4); ctx.lineTo(-12, 10); ctx.lineTo(-6, -2);
                ctx.moveTo(6, 4); ctx.lineTo(12, 10); ctx.lineTo(6, -2);
                ctx.fill();

                ctx.fillStyle = "#f8fafc";
                ctx.fillRect(-6, -22, 12, 26);
                ctx.fillStyle = "#0284c7";
                ctx.fillRect(-6, -12, 12, 5);

                ctx.fillStyle = "#ef4444";
                ctx.beginPath();
                ctx.moveTo(-6, -22); ctx.lineTo(0, -34); ctx.lineTo(6, -22);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            const phaseText = crashed ? "💥 BALLISTIC IMPACT" : isBurning ? "🔥 ENGINE BURN" : curVel > 0 ? "🛰️ MECO COAST" : "🪂 FREEFALL DESCENT";
            ctx.fillStyle = "#38bdf8";
            ctx.font = "bold 11px monospace";
            ctx.fillText(phaseText, 10, 18);
            ctx.fillStyle = "#94a3b8";
            ctx.fillText(`ALT: ${(curAlt / 1000).toFixed(2)} km | T+${simTime.toFixed(1)}s`, 10, 33);

            if (progress < 1) animFrameId = requestAnimationFrame(renderFrame);
        }
        animFrameId = requestAnimationFrame(renderFrame);
    }

    drawPostFlightOverlay([]);
