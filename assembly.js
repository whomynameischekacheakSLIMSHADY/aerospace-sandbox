function stepAssembly(delta) {
        if (assemblyAutoTimer) {
            clearInterval(assemblyAutoTimer);
            assemblyAutoTimer = null;
        }
        currentAssemblyStep = Math.max(1, Math.min(7, currentAssemblyStep + delta));
        renderAssemblyStep(currentAssemblyStep);
    }

    function autoAssembleRocket() {
        if (assemblyAutoTimer) clearInterval(assemblyAutoTimer);
        currentAssemblyStep = 1;
        renderAssemblyStep(currentAssemblyStep);
        assemblyAutoTimer = setInterval(() => {
            if (currentAssemblyStep >= 7) {
                clearInterval(assemblyAutoTimer);
                assemblyAutoTimer = null;
                return;
            }
            currentAssemblyStep++;
            renderAssemblyStep(currentAssemblyStep);
        }, 900);
    }

    function getToolsForMaterial(matName, propKey) {
        const tools = new Set(["Digital Calipers (±0.02 mm)", "Calibrated Torque Wrench"]);
        if (matName.includes("Carbon")) {
            tools.add("Vacuum Bagging & Resin Infusion Pump");
            tools.add("Diamond-Grit Composite Cutter");
        } else if (matName.includes("Steel") || matName.includes("Titanium") || matName.includes("Inconel")) {
            tools.add("Argon TIG Orbital Welder");
            tools.add("Carbide CNC Lathe & Boring Bar");
        } else {
            tools.add("3-Axis CNC Mill / Lathe");
            tools.add("Deburring & Anodizing Kit");
        }
        if (propKey !== "COLD_GAS_N2") {
            tools.add("ASME Hydrostatic Proof Pump");
            tools.add("DAQ Pressure & Thermocouple Logger");
        } else {
            tools.add("Regulated N₂ Fill Manifold & Relief Valve");
        }
        return Array.from(tools);
    }

     let assemblyDropAnimId = null;

    function drawAnimatedTool(ctx, stepNum, x, y, timeSec) {
        ctx.save();
        ctx.translate(x, y);
        const bob = Math.sin(timeSec * 5) * 4;
        if (stepNum === 1 || stepNum === 2 || stepNum === 7) {
            ctx.rotate(Math.sin(timeSec * 6) * 0.28);
            ctx.fillStyle = "#cbd5e1";
            ctx.fillRect(0, -3, 38, 6);
            ctx.beginPath(); ctx.arc(0, 0, 8, 0.5, Math.PI * 2 - 0.5); ctx.lineWidth = 3; ctx.strokeStyle = "#94a3b8"; ctx.stroke();
            ctx.fillStyle = "#facc15";
            ctx.fillRect(24, -4, 16, 8);
        } else if (stepNum === 3 || stepNum === 5) {
            ctx.translate(bob, 0);
            ctx.strokeStyle = "#f97316"; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(28, -14); ctx.lineTo(10, -4); ctx.lineTo(4, 2); ctx.stroke();
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath(); ctx.arc(0, 4, 4 + Math.random() * 3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#fef08a";
            for (let i = 0; i < 6; i++) {
                ctx.fillRect((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 22, 2, 2);
            }
        } else if (stepNum === 4) {
            ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 1.8; ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.moveTo(-45, bob * 3); ctx.lineTo(35, bob * 3); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = "#ef4444"; ctx.fillRect(26, bob * 3 - 5, 14, 10);
        } else {
            ctx.fillStyle = "#10b981"; ctx.fillRect(6, -12, 24, 18);
            ctx.fillStyle = "#064e3b"; ctx.fillRect(9, -9, 18, 8);
            ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(6, -3); ctx.lineTo(-6, 0); ctx.stroke();
        }
        ctx.restore();
    }

    function drawJointMagnifier(ctx, stepNum, part, timeSec) {
        const lx = 332, ly = 185, lr = 88;
        ctx.save();
        ctx.fillStyle = "#060d1a";
        ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = "#38bdf8"; ctx.stroke();

        ctx.save();
        ctx.beginPath(); ctx.arc(lx, ly, lr - 2, 0, Math.PI * 2); ctx.clip();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.12)"; ctx.lineWidth = 1;
        for (let gx = lx - lr; gx <= lx + lr; gx += 14) { ctx.beginPath(); ctx.moveTo(gx, ly - lr); ctx.lineTo(gx, ly + lr); ctx.stroke(); }
        for (let gy = ly - lr; gy <= ly + lr; gy += 14) { ctx.beginPath(); ctx.moveTo(lx - lr, gy); ctx.lineTo(lx + lr, gy); ctx.stroke(); }

        const pulse = Math.sin(timeSec * 4) * 3;
        ctx.strokeStyle = part.mat.color; ctx.fillStyle = part.mat.color + "33"; ctx.lineWidth = 2;

        if (stepNum === 1 || stepNum === 2) {
            ctx.fillRect(lx - 52, ly - 26 - pulse, 104, 20); ctx.strokeRect(lx - 52, ly - 26 - pulse, 104, 20);
            ctx.fillRect(lx - 52, ly + 8, 104, 22); ctx.strokeRect(lx - 52, ly + 8, 104, 22);
            ctx.fillStyle = "#f97316"; ctx.fillRect(lx - 44, ly + 3, 88, 5);
            [-32, 0, 32].forEach(bx => {
                ctx.fillStyle = "#facc15"; ctx.fillRect(lx + bx - 3, ly - 32 - pulse, 6, 36);
            });
        } else if (stepNum === 3 || stepNum === 4) {
            ctx.fillRect(lx - 46, ly - 44, 18, 88); ctx.strokeRect(lx - 46, ly - 44, 18, 88);
            ctx.beginPath(); ctx.moveTo(lx - 28, ly - 20); ctx.lineTo(lx + 44, ly + 28); ctx.lineTo(lx - 28, ly + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#4ade80"; ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(lx - 28, ly - 48); ctx.lineTo(lx - 28, ly + 48); ctx.stroke();
        } else if (stepNum === 5) {
            ctx.beginPath(); ctx.arc(lx, ly - 6, 44, Math.PI, 0); ctx.stroke();
            ctx.beginPath(); ctx.arc(lx, ly + 10, 44, 0, Math.PI); ctx.stroke();
            ctx.fillStyle = "#38bdf8"; ctx.fillRect(lx - 6, ly + 50, 12, 26);
            ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(lx - 42, ly + 2, 4, 0, Math.PI * 2); ctx.arc(lx + 42, ly + 2, 4, 0, Math.PI * 2); ctx.fill();
        } else if (stepNum === 6) {
            ctx.fillStyle = "#10b981"; ctx.fillRect(lx - 44, ly - 22, 38, 44);
            ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(lx + 22, ly, 22, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#f8fafc"; ctx.beginPath(); ctx.moveTo(lx - 6, ly); ctx.lineTo(lx, ly); ctx.stroke();
        } else {
            ctx.beginPath(); ctx.moveTo(lx, ly - 48 - pulse); ctx.lineTo(lx + 42, ly + 6 - pulse); ctx.lineTo(lx - 42, ly + 6 - pulse); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeRect(lx - 42, ly + 10, 84, 30);
            ctx.fillStyle = "#ef4444"; ctx.fillRect(lx - 48, ly + 8, 12, 4); ctx.fillRect(lx + 36, ly + 8, 12, 4);
        }
        ctx.restore();

        ctx.fillStyle = "#38bdf8"; ctx.font = "bold 10px monospace";
        ctx.fillText("3X JOINT CROSS-SECTION", lx - 66, ly - lr - 10);
        const captions = [
            "Throat Flange + 12 Studs",
            "Copper Gasket + Injector",
            "TIG Truss Gusset Weld",
            "Laser ±0.25° Fin Jig",
            "Dome Bulkhead + O-Rings",
            "Flight PCB + Drogue Chute",
            "Shear Pins + Nose Bulkhead"
        ];
        ctx.fillStyle = "#4ade80"; ctx.font = "bold 10px monospace";
        ctx.fillText(captions[stepNum - 1], lx - 72, ly + lr + 16);
        ctx.restore();
    }
    function renderAssemblyStep(stepNum) {
        if (!assemblyPartsCache || assemblyPartsCache.length < 7) return;
        if (assemblyDropAnimId !== null) {
            cancelAnimationFrame(assemblyDropAnimId);
            assemblyDropAnimId = null;
        }
        const student = isStudentSafeMode();
        const p0 = assemblyPartsCache[0], p1 = assemblyPartsCache[1], p2 = assemblyPartsCache[2];
        const p3 = assemblyPartsCache[3], p4 = assemblyPartsCache[4], p5 = assemblyPartsCache[5], p6 = assemblyPartsCache[6];
        const ordered = [p5, p4, p3, p6, p2, p1, p0];
        const stepLabels = student ? [
            { title: "Step 1 of 7 — Factory Solid Nozzle & Retainer Prep", desc: `Inspect the pre-certified ${p5.mat.name} (${p5.partMass} kg) and dry-fit the threaded motor retainer ring.` },
            { title: "Step 2 of 7 — Bond Commercial Motor Mount Tube", desc: `Epoxy the ${p4.mat.name} (${p4.partMass} kg) and laser-cut centering rings using 2-part structural epoxy.` },
            { title: "Step 3 of 7 — Anchor Kevlar Shock Cord & Bulkhead", desc: `Loop the ${p3.mat.name} (${p3.partMass} kg) securely around the forward motor-mount centering ring.` },
            { title: "Step 4 of 7 — Align & Epoxy Through-the-Wall Fins", desc: `Seat the ${p6.mat.name} fins (${p6.partMass} kg) using a 3D-printed alignment jig (±0.5°) and smooth epoxy fillets.` },
            { title: "Step 5 of 7 — Mate Kraft Phenolic Airframe Sections", desc: `Join the ${p2.mat.name} lower and upper tubes (${p2.partMass} kg) via a slotted coupler and drill 2 mm vent holes.` },
            { title: "Step 6 of 7 — Mount Altimeter Sled & Pack Parachute", desc: `Install the ${p1.mat.name} (${p1.partMass} kg), wire the recording altimeter, and pack the parachute in a Nomex heat shield.` },
            { title: "Step 7 of 7 — Fit 3D-Printed Nose Cone & CG/CP Check", desc: `Seat the ${p0.mat.name} (${p0.partMass} kg) with nylon shear pins and verify CG is ≥1.5 calibers ahead of CP.` }
        ] : [
            { title: "Step 1 of 7 — De Laval Bell Nozzle Mounting", desc: `Seat the ${p5.mat.name} bell nozzle (${p5.partMass} kg) onto the alignment cradle and torque the base mount ring.` },
            { title: "Step 2 of 7 — Combustion Chamber & Injector Mate", desc: `Lower the ${p4.mat.name} chamber (${p4.partMass} kg) onto the copper throat gasket and torque 12 inconel studs.` },
            { title: "Step 3 of 7 — Thrust Structure Integration", desc: `TIG-weld the ${p3.mat.name} truss frame (${p3.partMass} kg) over the engine mount to carry axial liftoff loads.` },
            { title: "Step 4 of 7 — Fin / Landing Gear Laser Alignment", desc: `Clamp the ${p6.mat.name} ${VEHICLE_SCALES[assemblyScaleCache]?.hasLegs ? "landing legs & grid fins" : "stabilizer fins"} (${p6.partMass} kg) using the laser alignment jig to ±0.25°.` },
            { title: "Step 5 of 7 — Propellant Tankage & Dome Stack", desc: `Mate the ${p2.mat.name} tank hull (${p2.partMass} kg) with double O-ring bulkheads and connect the main feedline.` },
            { title: "Step 6 of 7 — Avionics & Dual-Deploy Parachute Bay", desc: `Slide the ${p1.mat.name} avionics sled (${p1.partMass} kg), flight computer PCB, and drogue/main parachutes into place.` },
            { title: "Step 7 of 7 — Ogive Nose Cone & Shear Pin Closure", desc: `Seat the ${p0.mat.name} ogive nose cone (${p0.partMass} kg) onto the forward bulkhead and install nylon shear pins.` }
        ];

        const activePart = ordered[stepNum - 1];
        const info = stepLabels[stepNum - 1];
        document.getElementById('assemblyStepTitle').textContent = info.title;
        document.getElementById('assemblyStepDesc').textContent = info.desc;

        const tools = student
            ? ["School/Library 3D Printer & Laser Cutter", "Digital Calipers & Balance Scale", "2-Part Structural Epoxy & Fin Jig", "Multimeter Continuity Check"]
            : getToolsForMaterial(activePart.mat.name, assemblyPropCache);
        document.getElementById('assemblyToolsList').innerHTML = tools.map(t => `<span class="tool-pill">🔧 ${t}</span>`).join("");

        const ppe = student
            ? ["ANSI Z87.1 Safety Glasses", "Nitrile Epoxy Gloves", "Dust Mask (Sanding)", "School Advisor / NAR Mentor Supervision"]
            : ["ANSI Z87.1 Impact Safety Glasses", "Cut-Resistant Kevlar Gloves", assemblyPropCache !== "COLD_GAS_N2" ? "Cryo Face Shield & Apron + Blast Bunker" : "High-Pressure Hearing & Eye Protection"];
        document.getElementById('assemblyPpeList').innerHTML = ppe.map(p => `<span class="ppe-pill">🦺 ${p}</span>`).join("");
        const startT = performance.now();

        function drawPartShape(ctx, cx, g) {
            if (g.type === "fins") {
                ctx.beginPath();
                ctx.moveTo(cx - 24, g.y); ctx.lineTo(cx - 56, g.y + 54); ctx.lineTo(cx - 24, g.y + 42);
                ctx.moveTo(cx + 24, g.y); ctx.lineTo(cx + 56, g.y + 54); ctx.lineTo(cx + 24, g.y + 42);
                ctx.fill(); ctx.stroke();
            } else if (g.type === "nose") {
                ctx.beginPath();
                ctx.moveTo(cx, g.y);
                ctx.quadraticCurveTo(cx + 24, g.y + 24, cx + 24, g.y + g.h);
                ctx.lineTo(cx - 24, g.y + g.h);
                ctx.quadraticCurveTo(cx - 24, g.y + 24, cx, g.y);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.moveTo(cx - g.topW / 2, g.y);
                ctx.lineTo(cx + g.topW / 2, g.y);
                ctx.lineTo(cx + g.botW / 2, g.y + g.h);
                ctx.lineTo(cx - g.botW / 2, g.y + g.h);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
            }
        }

        function drawFrame(now) {
            const timeSec = (now - startT) / 1000;
            const canvas = document.getElementById('assemblyCanvas');
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            const w = canvas.width, h = canvas.height;
            ctx.clearRect(0, 0, w, h);

            ctx.strokeStyle = "rgba(56, 189, 248, 0.08)"; ctx.lineWidth = 1;
            for (let gx = 0; gx < w; gx += 16) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
            for (let gy = 0; gy < h; gy += 16) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

            const cx = 115;
            ctx.fillStyle = "#334155"; ctx.fillRect(24, h - 26, 182, 10);
            ctx.fillStyle = "#38bdf8"; ctx.fillRect(cx - 32, h - 30, 64, 4);

            const stackGeom = [
                { y: 342, h: 46, topW: 18, botW: 50, part: p5, type: "nozzle" },
                { y: 306, h: 34, topW: 36, botW: 20, part: p4, type: "chamber" },
                { y: 266, h: 38, topW: 48, botW: 48, part: p3, type: "frame" },
                { y: 276, h: 54, topW: 48, botW: 48, part: p6, type: "fins" },
                { y: 170, h: 94, topW: 48, botW: 48, part: p2, type: "tanks" },
                { y: 134, h: 34, topW: 48, botW: 48, part: p1, type: "avionics" },
                { y: 80, h: 52, topW: 0, botW: 48, part: p0, type: "nose" }
            ];

            for (let ghost = stepNum; ghost < 7; ghost++) {
                ctx.save(); ctx.strokeStyle = "rgba(148, 163, 184, 0.2)"; ctx.setLineDash([3, 3]);
                drawPartShape(ctx, cx, stackGeom[ghost]); ctx.restore();
            }

            let stackedMass = 0;
            for (let i = 0; i < stepNum; i++) {
                const g = stackGeom[i];
                stackedMass += g.part.partMass;
                const isNewest = (i === stepNum - 1);
                const hoverY = isNewest ? (-16 + Math.sin(timeSec * 4) * 5) : 0;

                ctx.save();
                ctx.translate(0, hoverY);
                ctx.fillStyle = g.part.mat.color + (isNewest ? "55" : "2b");
                ctx.strokeStyle = isNewest ? "#4ade80" : g.part.mat.color;
                ctx.lineWidth = isNewest ? 2.4 : 1.5;
                drawPartShape(ctx, cx, g);

                if (g.type === "tanks") {
                    ctx.strokeStyle = "rgba(248, 250, 252, 0.5)"; ctx.lineWidth = 1.2;
                    ctx.beginPath(); ctx.roundRect(cx - 16, g.y + 7, 32, 36, 8); ctx.stroke();
                    ctx.beginPath(); ctx.roundRect(cx - 16, g.y + 49, 32, 38, 8); ctx.stroke();
                    ctx.fillStyle = "#f8fafc"; ctx.font = "bold 8px monospace";
                    ctx.fillText("OX", cx - 6, g.y + 28); ctx.fillText("FUEL", cx - 10, g.y + 71);
                } else if (g.type === "avionics") {
                   ctx.fillStyle = "#f8fafc"; ctx.font = "bold 8px monospace";
ctx.fillText(isStudentSafeMode() ? "CHUTE" : "OX", cx - 10, g.y + 28);
ctx.fillText(isStudentSafeMode() ? "MOTOR" : "FUEL", cx - 11, g.y + 71);
                }
                ctx.restore();

                if (isNewest) {
                    ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 2;
                    [-16, 16].forEach(ax => {
                        ctx.beginPath(); ctx.moveTo(cx + ax, g.y - 12); ctx.lineTo(cx + ax, g.y - 1);
                        ctx.moveTo(cx + ax - 3, g.y - 5); ctx.lineTo(cx + ax, g.y - 1); ctx.lineTo(cx + ax + 3, g.y - 5);
                        ctx.stroke();
                    });
                    drawAnimatedTool(ctx, stepNum, cx + 30, g.y + g.h / 2, timeSec);
                    drawJointMagnifier(ctx, stepNum, g.part, timeSec);
                }
            }

            ctx.fillStyle = "#38bdf8"; ctx.font = "bold 10px monospace";
            ctx.fillText(`EXPLODED GUIDE ${stepNum}/7 | ${stackedMass.toFixed(1)} kg`, 16, 18);
            ctx.fillStyle = "#94a3b8";
            ctx.fillText(`MAT: ${activePart.mat.short}`, 16, h - 8);

            assemblyDropAnimId = requestAnimationFrame(drawFrame);
        }
        assemblyDropAnimId = requestAnimationFrame(drawFrame);
    }
