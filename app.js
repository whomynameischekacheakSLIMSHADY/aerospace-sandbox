function replayRocketAnimation() {
        if (lastSimData) {
            startRocketAnimation(lastSimData.points, lastSimData.burnTimeS, lastSimData.maxAltM, lastSimData.propKey);
            return;
        }
        runSimulation();
    }

    function initializeAccessibleControls() {
        document.querySelectorAll('input, textarea, select').forEach(control => {
            if (!control.name) control.name = control.id || control.type + '-' + Array.from(document.querySelectorAll(control.tagName)).indexOf(control);
            if (!control.getAttribute('aria-label') && control.id) {
                const label = document.querySelector(`label[for="${control.id}"]`);
                if (!label) control.setAttribute('aria-label', control.name);
            }
            if (control.type === 'number') control.setAttribute('inputmode', 'decimal');
        });
        document.querySelectorAll('canvas').forEach(canvas => {
            if (!canvas.getAttribute('aria-label')) {
                canvas.setAttribute('role', 'img');
                canvas.setAttribute('aria-label', canvas.id
                    ? canvas.id.replace(/([A-Z])/g, ' $1').replace(/^./, first => first.toUpperCase())
                    : 'Aerospace engineering chart');
            }
        });
    }

    initializeAccessibleControls();
    refreshFleetProfiles();
    initInteractiveCad();
    runAdvancedFlightStudy();
    runSixDofWindStudy();
    onEngineeringModeChange();
