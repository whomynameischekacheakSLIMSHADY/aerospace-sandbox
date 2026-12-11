function replayRocketAnimation() {
        if (lastSimData) {
            startRocketAnimation(lastSimData.points, lastSimData.burnTimeS, lastSimData.maxAltM, lastSimData.propKey);
            return;
        }
        runSimulation();
    }
    refreshFleetProfiles();
    initInteractiveCad();
    runAdvancedFlightStudy();
    onEngineeringModeChange();
