function evaluateEngineeringStrengths(ctx) {
        const wins = [];
        const student = isStudentSafeMode();
        if (student) {
            wins.push("🎓 Student Safe Propulsion: Uses a factory-sealed NAR/Tripoli commercial solid motor (zero cryogenics, zero chemical mixing).");
            wins.push("🏫 Free Makerspace Ready: Designed for 3D-printed PETG + laser-cut Baltic birch at your school lab or Oak Park / CPL Maker Lab.");
        } else {
            if (ctx.cleanScoreAdjusted === 100) {
                wins.push("100/100 Zero-Carbon Cleanliness: Exhaust produces zero greenhouse carbon emissions.");
            } else if (ctx.cleanScoreAdjusted >= 80) {
                wins.push(`High Environmental Score (${ctx.cleanScoreAdjusted}/100): Clean-burning propellant with minimal soot/particulates.`);
            }
            if (ctx.netCharge === 0) {
                wins.push("Charge-Neutral Subatomic Balance: Protons and electrons are balanced (0e net charge).");
            }
            if (ctx.prop_key !== "COLD_GAS_N2") {
                const reqO = (0.5 * ctx.hydrogen_atoms) + (2.0 * ctx.carbon_atoms);
                const ratio = ctx.oxygen_atoms / Math.max(reqO, 0.1);
                if (ratio >= 0.85 && ratio <= 1.15) {
                    wins.push(`Near-Stoichiometric O/F Ratio (${(ratio * 100).toFixed(0)}%): Maximizes combustion temperature and Specific Impulse.`);
                }
            }
        }
    
        if (ctx.twr >= 1.4 && ctx.twr <= 2.6) {
            wins.push(`Optimal Liftoff TWR (${ctx.twr.toFixed(2)}:1): Safe launch-rail clearance without excessive structural G-loads.`);
        } else if (ctx.twr > 2.6) {
            wins.push(`High-Acceleration Liftoff (${ctx.twr.toFixed(2)}:1 TWR): Rapid vertical climb minimizes gravity drag losses.`);
        }
        const propMassFrac = (ctx.liftoff_mass_kg - ctx.dry_mass_kg) / ctx.liftoff_mass_kg;
        if (propMassFrac >= 0.65) {
            wins.push(`High Propellant Mass Fraction (${(propMassFrac * 100).toFixed(1)}%): Strong structural efficiency boosts Tsiolkovsky Delta-V.`);
        }
        if (ctx.apogee_km >= ctx.target_altitude_km && ctx.twr > 1.0) {
            wins.push(`Mission Target Achieved: Simulated apogee (${ctx.apogee_km.toFixed(2)} km) meets or exceeds your ${ctx.target_altitude_km} km goal.`);
        }

        const box = document.getElementById('strengthBox');
        const list = document.getElementById('strengthList');
        if (!box || !list) return;
        list.innerHTML = "";
        if (wins.length > 0) {
            box.style.display = "block";
            wins.forEach(w => {
                const li = document.createElement('li');
                li.textContent = w;
                li.style.marginBottom = "4px";
                list.appendChild(li);
            });
        } else {
            box.style.display = "none";
        }
    }

    const AEROSPACE_MATERIALS = [
        { name: "Aluminum-Lithium 2195", short: "Al-Li 2195", density: 2710, yieldMpa: 520, maxTempK: 450, costPerKg: 14, color: "#38bdf8", sourceLabel: "Kaiser Aluminum", sourceUrl: "https://www.kaiseraluminum.com/" },
        { name: "Stainless Steel 304L", short: "304L Steel", density: 8000, yieldMpa: 215, maxTempK: 1150, costPerKg: 6, color: "#94a3b8", sourceLabel: "McMaster-Carr", sourceUrl: "https://www.mcmaster.com/stainless-steel/" },
        { name: "Carbon Fiber Composite", short: "Carbon CFRP", density: 1600, yieldMpa: 900, maxTempK: 480, costPerKg: 48, color: "#a78bfa", sourceLabel: "Rock West Composites", sourceUrl: "https://www.rockwestcomposites.com/" },
        { name: "Titanium Ti-6Al-4V", short: "Ti-6Al-4V", density: 4430, yieldMpa: 880, maxTempK: 820, costPerKg: 42, color: "#2dd4bf", sourceLabel: "Online Metals", sourceUrl: "https://www.onlinemetals.com/" },
        { name: "Copper-Chrome-Zirconium", short: "CuCrZr Alloy", density: 8900, yieldMpa: 310, maxTempK: 1350, costPerKg: 28, color: "#fb923c", sourceLabel: "McMaster-Carr", sourceUrl: "https://www.mcmaster.com/copper/" },
        { name: "Inconel 718 Superalloy", short: "Inconel 718", density: 8190, yieldMpa: 1035, maxTempK: 1650, costPerKg: 58, color: "#f43f5e", sourceLabel: "McMaster-Carr", sourceUrl: "https://www.mcmaster.com/" }
    ];

    const VEHICLE_SCALES = {
        IS_4FT: { dryKg: 5.5, wetKg: 11.5, bodyCm: 10.2, throatMm: 12.0, targetKm: 3.5, hasLegs: false },
        SOUNDING: { dryKg: 8.0, wetKg: 24.0, bodyCm: 15.0, throatMm: 16.0, targetKm: 35.0, hasLegs: false },
        KARMAN: { dryKg: 65.0, wetKg: 290.0, bodyCm: 32.0, throatMm: 42.0, targetKm: 105.0, hasLegs: false },
        SMALL_SAT: { dryKg: 950.0, wetKg: 12500.0, bodyCm: 120.0, throatMm: 165.0, targetKm: 180.0, hasLegs: false },
        HEAVY_BOOSTER: { dryKg: 24000.0, wetKg: 380000.0, bodyCm: 370.0, throatMm: 620.0, targetKm: 200.0, hasLegs: true }
    };

    function onVehicleScaleChange() {
        const scaleKey = document.getElementById('vehicle_scale').value;
        if (isStudentSafeMode() && scaleKey !== "IS_4FT") {
            document.getElementById('vehicle_scale').value = "IS_4FT";
            return;
        }
        const cfg = VEHICLE_SCALES[scaleKey];
        if (!cfg) return;
        document.getElementById('dry_mass_kg').value = cfg.dryKg;
        document.getElementById('liftoff_mass_kg').value = cfg.wetKg;
        document.getElementById('body_diameter_cm').value = cfg.bodyCm;
        document.getElementById('throat_diameter_mm').value = cfg.throatMm;
        document.getElementById('target_altitude_km').value = cfg.targetKm;
        runSimulation();
    }

    const STUDENT_SOLID_MOTOR_PROFILE = {
        name: "Illustrative Solid-Motor Physics Approximation (Not a Certified Motor Model)",
        gamma: 1.22,
        tc: 2650.0,
        mw_gas: 0.0245,
        cleanliness_score: 74,
        emissions: "Illustrative solid-motor exhaust approximation — actual emissions depend on the certified motor.",
        hazards: [
            "No propellant handling or chemistry is modeled. Use only certified commercial motors and follow their manufacturer instructions.",
            "Launch only through a recognized club or school program under its Range Safety Officer and applicable safety code.",
            "The simulated thrust, burn time, and trajectory are educational approximations, not flight certification or a motor performance curve."
        ],
        citation: "Educational approximation only; not manufacturer motor-performance data."
    };

    function isStudentSafeMode() {
        const el = document.getElementById('engineering_mode');
        return el ? el.value === "STUDENT" : true;
    }

    function toggleStudentTools() {
        const body = document.getElementById('studentToolsBody');
        if (body) body.style.display = body.style.display === 'none' ? 'block' : 'none';
    }

   function setEngineeringMode(modeVal) {
        const el = document.getElementById('engineering_mode');
        if (el) {
            el.value = modeVal;
            onEngineeringModeChange();
        }
    }

    function onEngineeringModeChange() {
        const student = isStudentSafeMode();
        const drawer = document.getElementById('studentToolsDrawer');
        const topBanner = document.getElementById('topStudentNotice');
        const motorGuide = document.getElementById('studentMotorGuide');
        const studentYearPlan = document.getElementById('studentYearPlan');
        const scaleSelect = document.getElementById('vehicle_scale');
        const costLabel = document.getElementById('costModeLabel');
        const modeSelect = document.getElementById('engineering_mode');
        const autoOptimizeButton = document.getElementById('autoOptimizeButton');
        const studentFixedInputs = [
            'chamber_pressure_mpa',
            'throat_diameter_mm',
            'liftoff_mass_kg',
            'dry_mass_kg',
            'body_diameter_cm',
            'target_altitude_km'
        ];
        studentFixedInputs.forEach(id => {
            const input = document.getElementById(id);
            if (input) input.readOnly = student;
        });
        if (autoOptimizeButton) {
            autoOptimizeButton.disabled = student;
            autoOptimizeButton.textContent = student
                ? "🔒 Student 4-Foot Build (Fixed & Low-Cost)"
                : "⚡ Auto-Optimize Rocket (MDO)";
        }
        document.querySelectorAll('.student-pro-chemistry').forEach(el => {
            el.style.display = student ? 'none' : 'block';
        });
        document.querySelectorAll('.pro-only-control').forEach(el => {
            el.style.display = student ? 'none' : '';
        });
        if (drawer) drawer.style.display = student ? 'block' : 'none';
        if (topBanner) topBanner.style.display = student ? 'flex' : 'none';
        if (motorGuide) motorGuide.style.display = student ? 'block' : 'none';
        if (studentYearPlan) studentYearPlan.style.display = student ? 'block' : 'none';
        if (scaleSelect) scaleSelect.disabled = student;
        if (costLabel) costLabel.textContent = student ? "Estimated Student BOM Materials" : "Estimated Pro BOM Materials";
        if (modeSelect) modeSelect.style.borderColor = student ? "var(--emerald)" : "var(--cyan)";
        if (student) {
            scaleSelect.value = "IS_4FT";
            document.getElementById('chamber_pressure_mpa').value = "2.5";
            document.getElementById('throat_diameter_mm').value = "12.0";
            onVehicleScaleChange();
        } else {
            if (scaleSelect) scaleSelect.value = "SOUNDING";
            onVehicleScaleChange();
        }
    }

    const STUDENT_SAFE_MATERIALS = {
        nose: { name: "3D-Printed PETG (School Lab)", short: "PETG 3D", density: 1270, yieldMpa: 50, maxTempK: 355, costPerKg: 18, color: "#38bdf8", sourceLabel: "MatterHackers", sourceUrl: "https://www.matterhackers.com/store/c/3d-printer-filament" },
        avionics: { name: "PETG Sled + Birch Bulkhead", short: "PETG/Birch", density: 1100, yieldMpa: 55, maxTempK: 355, costPerKg: 15, color: "#a78bfa", sourceLabel: "MatterHackers / McMaster-Carr", sourceUrl: "https://www.matterhackers.com/" },
        airframe: { name: "Kraft Phenolic Body Tube", short: "Phenolic", density: 950, yieldMpa: 65, maxTempK: 420, costPerKg: 12, color: "#2dd4bf", sourceLabel: "Apogee Components", sourceUrl: "https://www.apogeerockets.com/" },
        harness: { name: "Kevlar Cord + Birch Rings", short: "Kevlar/Birch", density: 1150, yieldMpa: 120, maxTempK: 450, costPerKg: 16, color: "#94a3b8", sourceLabel: "Apogee Components", sourceUrl: "https://www.apogeerockets.com/" },
        motorMount: { name: "Certified Commercial Motor Tube", short: "29/38mm Mount", density: 1350, yieldMpa: 140, maxTempK: 650, costPerKg: 20, color: "#fb923c", sourceLabel: "Apogee Components", sourceUrl: "https://www.apogeerockets.com/" },
        nozzle: { name: "Factory Phenolic Solid Nozzle", short: "Factory Nozzle", density: 1750, yieldMpa: 110, maxTempK: 3200, costPerKg: 15, color: "#f43f5e", sourceLabel: "Estes Rockets (certified motors)", sourceUrl: "https://estesrockets.com/" },
        fins: { name: "3mm Baltic Birch (Laser-Cut)", short: "Baltic Birch", density: 680, yieldMpa: 75, maxTempK: 430, costPerKg: 11, color: "#4ade80", sourceLabel: "McMaster-Carr (plywood)", sourceUrl: "https://www.mcmaster.com/plywood/" }
    };
    function pickCheapestSafeMaterial(reqTempK, reqStressMpa, preferLowDensity) {
        const safe = AEROSPACE_MATERIALS.filter(m => m.maxTempK >= reqTempK && m.yieldMpa >= reqStressMpa);
        if (safe.length === 0) return { mat: AEROSPACE_MATERIALS[5], warning: "EXTREME LOAD" };
        safe.sort((a, b) => {
            const scoreA = a.costPerKg * (preferLowDensity ? (a.density / 3000) : 1);
            const scoreB = b.costPerKg * (preferLowDensity ? (b.density / 3000) : 1);
            return scoreA - scoreB;
        });
        return { mat: safe[0], warning: null };
    }

    function updateComplexRocketDesign(tc, pcMpa, dryKg, bodyCm, propKey) {
        const tbody = document.getElementById('bomTableBody');
        if (!tbody) return;
        const student = isStudentSafeMode();
        const scaleKey = document.getElementById('vehicle_scale')?.value || "IS_4FT";
        const isCryo = !student && propKey !== "COLD_GAS_N2";
        const wallTempChamber = (student || propKey === "COLD_GAS_N2") ? 320 : Math.min(1580, tc * 0.36);
        const wallTempNozzle = (student || propKey === "COLD_GAS_N2") ? 310 : Math.min(1480, tc * 0.33);
        const hoopStressMpa = Math.max(120, pcMpa * 45);

        const subsystems = student ? [
            { name: "1. Ogive Nose Cone & Shoulder", massFrac: 0.14, reqTemp: 320, reqStress: 35, customMat: STUDENT_SAFE_MATERIALS.nose },
            { name: "2. Altimeter & Parachute Bay", massFrac: 0.14, reqTemp: 320, reqStress: 40, customMat: STUDENT_SAFE_MATERIALS.avionics },
            { name: "3. Upper & Lower Airframe Tubes", massFrac: 0.32, reqTemp: 330, reqStress: 45, customMat: STUDENT_SAFE_MATERIALS.airframe },
            { name: "4. Kevlar Harness & Centering Rings", massFrac: 0.10, reqTemp: 350, reqStress: 55, customMat: STUDENT_SAFE_MATERIALS.harness },
            { name: "5. Certified Commercial Motor Mount", massFrac: 0.12, reqTemp: 520, reqStress: 80, customMat: STUDENT_SAFE_MATERIALS.motorMount },
            { name: "6. Pre-Certified Solid Motor Nozzle", massFrac: 0.06, reqTemp: 3000, reqStress: 80, customMat: STUDENT_SAFE_MATERIALS.nozzle },
            { name: "7. Through-the-Wall Swept Fins", massFrac: 0.12, reqTemp: 340, reqStress: 55, customMat: STUDENT_SAFE_MATERIALS.fins }
        ] : [
            { name: "1. Ogive Nose Cone & Fairing", massFrac: 0.12, reqTemp: 440, reqStress: 200, lowDens: true },
            { name: "2. Avionics & Telemetry Bay", massFrac: 0.08, reqTemp: 380, reqStress: 180, lowDens: true },
            { name: isCryo ? "3. Cryogenic Propellant Tanks" : "3. High-Pressure Gas Vessel", massFrac: 0.36, reqTemp: 400, reqStress: hoopStressMpa, lowDens: false },
            { name: "4. Interstage & Thrust Frame", massFrac: 0.18, reqTemp: 550, reqStress: 480, lowDens: false },
            { name: "5. Regen-Cooled Chamber", massFrac: 0.12, reqTemp: wallTempChamber, reqStress: hoopStressMpa * 1.15, lowDens: false },
            { name: "6. De Laval Bell Nozzle", massFrac: 0.08, reqTemp: wallTempNozzle, reqStress: 300, lowDens: false },
            { name: VEHICLE_SCALES[scaleKey]?.hasLegs ? "7. Grid Fins & Landing Legs" : "7. Aerodynamic Stabilizer Fins", massFrac: 0.06, reqTemp: 620, reqStress: 350, lowDens: true }
        ];

        tbody.innerHTML = "";
        let totalCost = 0;
        const resolvedParts = [];

        subsystems.forEach(sub => {
            const partMass = +(dryKg * sub.massFrac).toFixed(2);
            const pick = sub.customMat ? { mat: sub.customMat, warning: null } : pickCheapestSafeMaterial(sub.reqTemp, sub.reqStress, sub.lowDens);
            const partCost = partMass * pick.mat.costPerKg;
            totalCost += partCost;
            resolvedParts.push({ ...sub, partMass, mat: pick.mat, partCost });

            const tempMargin = Math.round(pick.mat.maxTempK - sub.reqTemp);
            const marginText = student ? "Student Safe ✓" : (pick.warning || `+${tempMargin} K / ${pick.mat.yieldMpa} MPa`);
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${sub.name}</strong></td>
                <td><span style="color:${pick.mat.color}; font-weight:700;">● ${pick.mat.name}</span> ($${pick.mat.costPerKg}/kg)<br><a class="bom-source" href="${pick.mat.sourceUrl}" target="_blank" rel="noopener noreferrer">Supplier catalog: ${pick.mat.sourceLabel}</a></td>
                <td style="font-family:monospace; color:${pick.warning ? 'var(--crimson)' : 'var(--emerald)'};">${marginText}</td>
                <td style="text-align:right; font-family:monospace;">${partMass.toLocaleString()} kg</td>
                <td style="text-align:right; font-family:monospace;">$${partCost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</td>
            `;
            tbody.appendChild(tr);
        });

        const totalRow = document.createElement('tr');
        totalRow.className = "bom-total";
        totalRow.innerHTML = `
            <td colspan="3">TOTAL VEHICLE HARDWARE (${student ? "Student Safe Makerspace Build" : "Cheapest Safe Industrial Build"})</td>
            <td style="text-align:right; font-family:monospace;">${dryKg.toLocaleString()} kg</td>
            <td style="text-align:right; font-family:monospace;">$${totalCost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</td>
        `;
        tbody.appendChild(totalRow);

        document.getElementById('bomDryMassBadge').textContent = `${dryKg.toLocaleString()} kg (${bodyCm} cm Ø)`;
        document.getElementById('bomTotalCostBadge').textContent = `$${totalCost.toLocaleString(undefined, { maximumFractionDigits: 0 })} USD`;
        drawRocketCadBlueprint(resolvedParts, bodyCm, scaleKey);
        renderBuildRoadmap(resolvedParts, pcMpa, tc, bodyCm, propKey, scaleKey);
        initAssemblyBay(resolvedParts, propKey, scaleKey);
    }

    function renderBuildRoadmap(parts, pcMpa, tc, bodyCm, propKey, scaleKey) {
        const container = document.getElementById('buildRoadmapList');
        if (!container) return;
        const student = isStudentSafeMode();
        const throatMm = getSafeNumber('throat_diameter_mm', 8.5);
        const wetKg = getSafeNumber('liftoff_mass_kg', 2.6);
        const dryKg = getSafeNumber('dry_mass_kg', 1.8);
        const propKg = Math.max(0, wetKg - dryKg);
        const p0 = parts[0], p1 = parts[1], p2 = parts[2], p3 = parts[3];
        const p4 = parts[4], p5 = parts[5], p6 = parts[6];

        if (student) {
            const steps = [
                { title: "Phase 1 — Free School / Library 3D Printing & Laser Cutting", detail: `3D-print the <strong>${p0.mat.name}</strong> nose cone (${p0.partMass} kg) and <strong>${p1.mat.name}</strong> avionics sled at your high school robotics lab, and laser-cut <strong>${p6.mat.name}</strong> swept fins + centering rings at Oak Park Public Library or CPL Maker Lab.` },
                { title: "Phase 2 — Airframe Slotting & Commercial Motor Mount Bonding (Zero Cryo)", detail: `Slot the <strong>${p2.mat.name}</strong> lower airframe (${bodyCm} cm Ø) and bond the <strong>${p4.mat.name}</strong> (${p4.partMass} kg) with 2-part structural epoxy and plywood centering rings.` },
                { title: "Phase 3 — Through-the-Wall Fin Alignment & Epoxy Fillets", detail: `Seat the <strong>${p6.mat.name}</strong> fins (${p6.partMass} kg) through the airframe slots directly onto the motor tube using an alignment jig (±0.5°), then apply smooth structural epoxy fillets.` },
                { title: "Phase 4 — Kevlar Shock Cord, Nomex Shield & Parachute Rigging", detail: `Anchor the <strong>${p3.mat.name}</strong> recovery harness to the forward centering ring, pack a ripstop nylon parachute inside a flameproof Nomex blanket, and mount a barometric recording altimeter in the upper bay.` },
                { title: "Phase 5 — CG / CP Stability Check & Certified Commercial Motor Selection", detail: `Verify Center of Gravity (CG) sits <strong>1.5–2.0 body calibers forward of Center of Pressure (CP)</strong> with the selected motor installed. This app does not estimate motor class or performance; choose only an appropriately certified commercial motor using manufacturer data and a qualified NAR/Tripoli mentor—never mix raw chemicals.` },
                { title: "Phase 6 — Mentor Inspection & Sanctioned Club Launch", detail: `Have your school IS advisor and NAR/Tripoli mentor inspect rail buttons, shear pins, and ignition continuity before flying under a Range Safety Officer (RSO) at an Illinois club launch.` }
            ];
            container.innerHTML = steps.map(s => `<div class="build-step"><strong>${s.title}:</strong> ${s.detail}</div>`).join("");
            return;
        }

        const hydroTestMpa = (pcMpa * 1.5).toFixed(2);
        const isCryo = propKey !== "COLD_GAS_N2";
        const steps = [
            { title: "Phase 1 — Airframe & Nose Cone Fabrication", detail: `CNC-turn or lay up the <strong>${p0.mat.name}</strong> ogive nose cone (${p0.partMass} kg) and <strong>${p1.mat.name}</strong> avionics bay (${p1.partMass} kg) to a <strong>${bodyCm} cm</strong> outer diameter. Machine flush bulkhead O-ring grooves for telemetry and recovery deployment.` },
            { title: isCryo ? "Phase 2 — Cryogenic Tank Welding & ASME Hydro-Proof" : "Phase 2 — High-Pressure Gas Vessel Proof Test", detail: `Fabricate the <strong>${p2.mat.name}</strong> propellant tankage (${p2.partMass} kg) rated for <strong>${propKg.toFixed(1)} kg</strong> of propellant. Hydrostatically proof-test with water to <strong>${hydroTestMpa} MPa (1.5× MEOP)</strong> to verify zero permanent deformation before propellant loading.` },
            { title: "Phase 3 — Thrust Structure & Fin/Landing Integration", detail: `Assemble the <strong>${p3.mat.name}</strong> thrust frame (${p3.partMass} kg) and mount the <strong>${p6.mat.name}</strong> ${VEHICLE_SCALES[scaleKey]?.hasLegs ? "grid fins and deployable landing legs" : "aerodynamic stabilizer fins"} (${p6.partMass} kg) within ±0.25° alignment tolerance.` },
            { title: "Phase 4 — Combustion Chamber & De Laval Nozzle Machining", detail: `Precision-machine the <strong>${p4.mat.name}</strong> combustion chamber (${p4.partMass} kg) and <strong>${p5.mat.name}</strong> bell nozzle (${p5.partMass} kg) to a <strong>${throatMm.toFixed(1)} mm</strong> throat diameter${isCryo ? ` with regenerative cooling channels to hold wall temperatures safely below ${p4.mat.maxTempK} K` : ""}.` },
            { title: "Phase 5 — Avionics, Dual-Deploy Parachute & Sensor Calibration", detail: `Install redundant barometric/IMU flight computers, calibrate chamber pressure transducers up to <strong>${pcMpa.toFixed(1)} MPa</strong>, and bench-test apogee drogue and main recovery pyrotechnic circuits.` },
            { title: "Phase 6 — Cold-Flow Check, Static Fire & Launch Readiness", detail: `Run inert nitrogen leak and valve actuation checks, execute a tethered static hot-fire test to verify nominal <strong>${pcMpa.toFixed(1)} MPa</strong> chamber pressure, and clear range safety for flight.` }
        ];
        container.innerHTML = steps.map(s => `<div class="build-step"><strong>${s.title}:</strong> ${s.detail}</div>`).join("");
    }

    let assemblyPartsCache = [];
    let assemblyPropCache = "HYDROLOX";
    let assemblyScaleCache = "SOUNDING";
    let currentAssemblyStep = 7;
    let assemblyAutoTimer = null;

    function initAssemblyBay(parts, propKey, scaleKey) {
        assemblyPartsCache = parts;
        assemblyPropCache = propKey;
        assemblyScaleCache = scaleKey;
        if (!assemblyAutoTimer) {
            renderAssemblyStep(currentAssemblyStep);
        }
    }

function drawRocketCadBlueprint(parts, bodyCm, scaleKey) {
        const canvas = document.getElementById('rocketCadCanvas');
        if (!canvas) return;
        const student = isStudentSafeMode();
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
        ctx.lineWidth = 1;
        for (let gx = 0; gx < w; gx += 20) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
        for (let gy = 0; gy < h; gy += 20) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

        const cx = 135;
        ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(cx, 22); ctx.lineTo(cx, h - 22); ctx.stroke();
        ctx.setLineDash([]);

        const stages = [
            { y: 36, h: 68, topW: 0, botW: 48, label: "1. Nose Cone", color: parts[0].mat.color },
            { y: 104, h: 36, topW: 48, botW: 48, label: student ? "2. Chute Bay" : "2. Avionics", color: parts[1].mat.color },
            { y: 140, h: 118, topW: 48, botW: 48, label: student ? "3. Body Tubes" : "3. Prop Tanks", color: parts[2].mat.color },
            { y: 258, h: 42, topW: 48, botW: 48, label: student ? "4. Centering Ring" : "4. Thrust Frame", color: parts[3].mat.color },
            { y: 300, h: 38, topW: 34, botW: 22, label: student ? "5. Motor Mount" : "5. Chamber", color: parts[4].mat.color },
            { y: 338, h: 58, topW: 18, botW: 48, label: student ? "6. Solid Nozzle" : "6. Bell Nozzle", color: parts[5].mat.color }
        ];

        ctx.font = "11px monospace";
        stages.forEach(s => {
            ctx.fillStyle = s.color + "33";
            ctx.strokeStyle = s.color;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(cx - s.topW / 2, s.y);
            ctx.lineTo(cx + s.topW / 2, s.y);
            ctx.lineTo(cx + s.botW / 2, s.y + s.h);
            ctx.lineTo(cx - s.botW / 2, s.y + s.h);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            const midY = s.y + s.h / 2;
            ctx.strokeStyle = "#64748b";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx + Math.max(s.topW, s.botW) / 2 + 6, midY);
            ctx.lineTo(205, midY);
            ctx.stroke();
            ctx.fillStyle = "#f8fafc";
            ctx.fillText(s.label, 210, midY + 4);
        });

        ctx.strokeStyle = parts[6].mat.color;
        ctx.fillStyle = parts[6].mat.color + "44";
        ctx.beginPath();
        ctx.moveTo(cx - 24, 279); ctx.lineTo(cx - 56, 352); ctx.lineTo(cx - 24, 336);
        ctx.moveTo(cx + 24, 279); ctx.lineTo(cx + 56, 352); ctx.lineTo(cx + 24, 336);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 11px monospace";
        ctx.fillText(`CAD BLUEPRINT: ${scaleKey} (${student ? "STUDENT" : "PRO"})`, 14, 20);
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(`BODY Ø: ${bodyCm} cm | FINS: ${parts[6].mat.short}`, 14, h - 10);
   }
