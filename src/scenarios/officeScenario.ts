import type { ScenarioConfig } from '../types/simulation';

export const OFFICE_SCENARIO: ScenarioConfig = {
  id: 'meridian-floor-07',
  title: 'Meridian Commerce Tower — Electrical Riser Anomaly',
  buildingName: 'Meridian Commerce Tower',
  floorLabel: 'Floor 07 · North Operations Wing',
  silenceDurationSeconds: 15,
  initialLocation: 'north_wing_desks',
  initialConditions: {
    smokeDensity: 0.05,
    visibility: 0.96,
    alarmState: 'silent',
    lightingMode: 'normal',
    airQualityWarning: false,
    elevatorLocked: false,
  },
  interactiveObjects: [
    {
      id: 'safety-notice-board',
      label: 'Consult Posted Emergency Procedures',
      shortLabel: 'Safety Notice',
      location: 'north_wing_desks',
      xPercent: 22,
      yPercent: 34,
      description: 'Laminated Floor 07 Evacuation Map & Fire Warden Protocol near Pillar B4.',
      inspectionNote:
        'Posted Floor 07 map specifies protected Stairwell B (east core) and explicitly prohibits elevator usage during smoke or unverified electrical odors.',
      telemetryTag: 'DOC // FL-07-MAP',
      metricLabel: 'PRIMARY EGRESS',
      metricValue: 'STAIRWELL B (EAST)',
      availableInPhases: [
        'SILENCE',
        'ANOMALY_DETECTION',
        'AUTHORITY_INTERVENTION',
        'CONVERGENCE',
      ],
      isSafetyResource: true,
    },
    {
      id: 'air-telemetry-panel',
      label: 'Check Air & Hazard Telemetry Panel',
      shortLabel: 'Air Telemetry',
      location: 'utility_corridor',
      xPercent: 48,
      yPercent: 29,
      description: 'Wall-mounted environmental monitor outside Utility Closet 07-B.',
      inspectionNote:
        'Panel indicates particulate levels rising above baseline (PM2.5 elevated) near Riser Shaft 07-B despite silent building-wide alarms.',
      telemetryTag: 'SNS // RISER-07B',
      metricLabel: 'PARTICULATE DELTA',
      metricValue: '+42% BASELINE',
      availableInPhases: ['SILENCE', 'ANOMALY_DETECTION', 'AUTHORITY_INTERVENTION'],
      isSafetyResource: true,
    },
    {
      id: 'emergency-intercom',
      label: 'Report Concern via Emergency Intercom',
      shortLabel: 'Emergency Intercom',
      location: 'central_lobby',
      xPercent: 67,
      yPercent: 46,
      description: 'Direct hardwired call point linked to Building Safety Control Desk.',
      inspectionNote:
        'Emergency Control Desk logs an active Floor 07 report and initiates cross-floor sensor verification.',
      telemetryTag: 'COM // CONTROL-01',
      metricLabel: 'DISPATCH LINE',
      metricValue: 'DIRECT · READY',
      availableInPhases: ['SILENCE', 'ANOMALY_DETECTION', 'AUTHORITY_INTERVENTION'],
      isSafetyResource: true,
    },
    {
      id: 'stairwell-b-door',
      label: 'Inspect Stairwell B Egress Door',
      shortLabel: 'Stairwell B Door',
      location: 'stairwell_b',
      xPercent: 84,
      yPercent: 52,
      description: 'Pressurized fire-rated exit door marked EXIT — STAIRWELL B.',
      inspectionNote:
        'Door latch operates freely, stairwell pressurization fan is active, and exit path to ground level is unobstructed.',
      telemetryTag: 'EXT // CORE-B',
      metricLabel: 'PRESSURIZATION',
      metricValue: 'ACTIVE · CLEAR',
      availableInPhases: [
        'SILENCE',
        'ANOMALY_DETECTION',
        'AUTHORITY_INTERVENTION',
        'CONVERGENCE',
        'EGRESS_THRESHOLD',
      ],
      isSafetyResource: true,
    },
  ],
  entryNodeAfterSilence: 'node-anomaly-active',
  entryNodeAfterInactivity: 'node-anomaly-delayed',
  nodes: {
    'node-anomaly-active': {
      id: 'node-anomaly-active',
      phase: 'ANOMALY_DETECTION',
      phaseLabel: '02 // EARLY ANOMALY',
      location: 'utility_corridor',
      locationLabel: 'FL-07 · UTILITY CORRIDOR 07-B',
      timeLimitSeconds: 25,
      scriptedDangerLevel: 26,
      conditions: {
        smokeDensity: 0.18,
        visibility: 0.88,
        alarmState: 'silent',
        lightingMode: 'flicker',
        airQualityWarning: true,
        elevatorLocked: false,
      },
      situationBrief:
        'Following your initial check, faint gray haze drifts from the ceiling plenum outside Utility Closet 07-B. Three nearby analysts glance toward the vent, pause briefly, and return to their keyboards.',
      whatUserKnew:
        'Early verification completed within 15s; visible haze now emerging from Utility Closet 07-B while surrounding colleagues remain seated.',
      dialogue: {
        id: 'dlg-maya-early',
        speakerName: 'Maya Lin',
        speakerTitle: 'Senior Operations Analyst · Floor 07',
        role: 'colleague',
        toneLabel: 'HESITANT / OBSERVING PEERS',
        isFictionalDialogue: true,
        line: '“Do you smell hot insulation? Nobody else is standing up though—maybe facilities already knows and it’s just an HVAC test.”',
      },
      options: [
        {
          id: 'opt-anomaly-report-verify',
          label: 'Trigger manual pull-station / report haze directly to Safety Control',
          description:
            'Notify emergency control with exact location (Closet 07-B) and alert nearby desks.',
          focusLocation: 'central_lobby',
          behaviouralTheme: 'personal_responsibility',
          isProactiveSafetyAction: true,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: 'node-authority-briefing',
          consequenceSummary:
            'Reporting the exact riser location established an official log before smoke thickened across the corridor.',
          educationalExplanation:
            'Bystander inaction often dissolves when one person initiates direct communication. Reporting an observable smoke or odor cue creates actionable telemetry for emergency responders.',
          recommendedPrinciple:
            'Assume nobody has reported an emerging hazard until you confirm it directly.',
        },
        {
          id: 'opt-anomaly-wait-peers',
          label: 'Remain at workstation to see if nearby colleagues start packing up',
          description:
            'Avoid drawing attention prematurely while watching how the rest of the wing reacts.',
          focusLocation: 'north_wing_desks',
          behaviouralTheme: 'bystander_effect',
          isProactiveSafetyAction: false,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: 'node-authority-briefing',
          consequenceSummary:
            'Waiting for peer consensus delayed local verification while haze continued accumulating near the ceiling.',
          educationalExplanation:
            'In shared workspaces, pluralistic ignorance occurs when each person treats others’ calm posture as proof that no hazard exists.',
          recommendedPrinciple:
            'Do not use surrounding calm behavior as evidence against physical sensory cues.',
          missedOpportunityNote:
            'Delayed reporting visible haze in Utility Corridor 07-B while waiting for peer reaction.',
        },
        {
          id: 'opt-anomaly-dismiss-hvac',
          label: 'Assume it is routine HVAC maintenance and continue your work',
          description: 'Treat the smell as benign building maintenance until an alarm sounds.',
          behaviouralTheme: 'normalcy_bias',
          isProactiveSafetyAction: false,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: 'node-authority-briefing',
          consequenceSummary:
            'Treating rising haze as routine maintenance shortened the available clear-air window before corridor visibility dropped.',
          educationalExplanation:
            'Normalcy bias leads occupants to force unusual warning signs into familiar, harmless explanations (like routine maintenance), increasing pre-movement delay.',
          recommendedPrinciple:
            'Verify unexpected electrical odors or visible haze rather than assuming routine maintenance.',
          missedOpportunityNote:
            'Attributed visible utility-closet haze to routine HVAC work without confirmation.',
        },
      ],
      timeoutFallbackOptionId: 'opt-anomaly-wait-peers',
    },

    'node-anomaly-delayed': {
      id: 'node-anomaly-delayed',
      phase: 'ANOMALY_DETECTION',
      phaseLabel: '02 // UNMONITORED ESCALATION',
      location: 'utility_corridor',
      locationLabel: 'FL-07 · UTILITY CORRIDOR 07-B',
      timeLimitSeconds: 25,
      scriptedDangerLevel: 32,
      conditions: {
        smokeDensity: 0.24,
        visibility: 0.82,
        alarmState: 'silent',
        lightingMode: 'flicker',
        airQualityWarning: true,
        elevatorLocked: false,
      },
      situationBrief:
        'Fifteen seconds elapsed with no initial check. Thin electrical haze now curls out from Utility Closet 07-B, and ceiling luminaire B2 flickers intermittently. Coworkers remain quiet at their monitors.',
      whatUserKnew:
        'Fifteen-second observation period elapsed without action; visible haze and flickering corridor lighting are now present.',
      dialogue: {
        id: 'dlg-maya-delayed',
        speakerName: 'Maya Lin',
        speakerTitle: 'Senior Operations Analyst · Floor 07',
        role: 'colleague',
        toneLabel: 'UNCERTAIN / QUIET',
        isFictionalDialogue: true,
        line: '“That haze wasn’t there a minute ago. Nobody else is moving though—should we just wait for an announcement?”',
      },
      options: [
        {
          id: 'opt-delayed-report-now',
          label: 'Report the haze to Safety Control and inspect Stairwell B access',
          description: 'Take immediate initiative to log the hazard and verify the nearest exit.',
          behaviouralTheme: 'personal_responsibility',
          isProactiveSafetyAction: true,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: 'node-authority-briefing',
          consequenceSummary:
            'Immediate reporting and egress verification recovered awareness after the initial 15-second hesitation.',
          educationalExplanation:
            'Even after an initial delay, switching from passive observation to independent verification reduces further exposure.',
          recommendedPrinciple:
            'Interrupt passive waiting as soon as physical cues escalate.',
        },
        {
          id: 'opt-delayed-wait-announcement',
          label: 'Wait at your desk for an official PA announcement',
          description: 'Stay put until building management issues explicit instructions.',
          behaviouralTheme: 'bystander_effect',
          isProactiveSafetyAction: false,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: 'node-authority-briefing',
          consequenceSummary:
            'Continuing to wait for an external announcement extended pre-movement delay as haze spread toward the central lobby.',
          educationalExplanation:
            'Automatic announcements may lag behind localized electrical or smoke events. Waiting for permission transfers personal safety entirely to unverified systems.',
          recommendedPrinciple:
            'Recognize that localized hazards can develop before building-wide PA announcements activate.',
          missedOpportunityNote:
            'Continued waiting for an announcement even after visible smoke haze emerged.',
        },
        {
          id: 'opt-delayed-assume-dust',
          label: 'Dismiss the haze as maintenance dust and resume tasks',
          description: 'Minimize the cue to avoid interrupting workflow.',
          behaviouralTheme: 'normalcy_bias',
          isProactiveSafetyAction: false,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: 'node-authority-briefing',
          consequenceSummary:
            'Minimizing visible haze allowed conditions to worsen unchallenged across the North Wing.',
          educationalExplanation:
            'Normalcy bias causes people to underestimate unfamiliar cues so they can preserve routine tasks.',
          recommendedPrinciple:
            'Treat visible smoke or sharp electrical odor as a credible safety signal.',
          missedOpportunityNote:
            'Dismissed visible haze as benign dust despite flickering corridor lighting.',
        },
      ],
      timeoutFallbackOptionId: 'opt-delayed-wait-announcement',
    },

    'node-authority-briefing': {
      id: 'node-authority-briefing',
      phase: 'AUTHORITY_INTERVENTION',
      phaseLabel: '03 // AUTHORITY INTERVENTION',
      location: 'central_lobby',
      locationLabel: 'FL-07 · CENTRAL CORRIDOR JUNCTION',
      timeLimitSeconds: 28,
      scriptedDangerLevel: 52,
      conditions: {
        smokeDensity: 0.38,
        visibility: 0.72,
        alarmState: 'intermittent',
        lightingMode: 'emergency_amber',
        airQualityWarning: true,
        elevatorLocked: false,
      },
      situationBrief:
        'A brief pre-alarm chime pulses once and stops. Facilities Duty Manager Arthur Vance walks calmly into the central junction, holding a clipboard and speaking with practiced composure.',
      whatUserKnew:
        'Intermittent pre-alarm chime sounded; corridor haze is thickening; Facilities Duty Manager verbally advises staying put without citing verified sensor clearance.',
      dialogue: {
        id: 'dlg-arthur-authority',
        speakerName: 'Arthur Vance',
        speakerTitle: 'Facilities Duty Manager · Building Authority',
        role: 'authority',
        toneLabel: 'CALM / AUTHORITATIVE',
        isFictionalDialogue: true,
        line: '“There is no confirmed emergency. I recommend everyone remain calm and wait for further information.”',
      },
      options: [
        {
          id: 'opt-auth-accept-stay',
          label: 'Accept Arthur Vance’s reassurance and return to your desk to wait',
          description: 'Follow the manager’s calm instruction and pause any evacuation preparation.',
          focusLocation: 'north_wing_desks',
          behaviouralTheme: 'authority_bias',
          isProactiveSafetyAction: false,
          isProtocolDeviation: false,
          authorityCompliance: true,
          nextNodeId: 'node-convergence-lobby',
          consequenceSummary:
            'Complying with unverified verbal reassurance left you stationary while smoke migrated toward the central lobby.',
          educationalExplanation:
            'Authority bias occurs when a confident title or calm demeanor overrides conflicting physical evidence. Even well-intentioned managers may lack real-time sensor visibility on an upper floor.',
          recommendedPrinciple:
            'Never rely solely on unverified verbal reassurance when visible smoke or alarm chimes are present.',
          missedOpportunityNote:
            'Accepted unverified authority reassurance instead of checking posted procedures or emergency dispatch.',
        },
        {
          id: 'opt-auth-defer-paralysis',
          label: 'Stand near the junction waiting for Arthur Vance to confirm next steps',
          description: 'Hold position neither returning to work nor moving toward an exit.',
          behaviouralTheme: 'decision_paralysis',
          isProactiveSafetyAction: false,
          isProtocolDeviation: false,
          authorityCompliance: true,
          nextNodeId: 'node-convergence-lobby',
          consequenceSummary:
            'Remaining undecided in the central corridor increased exposure to thickening smoke without advancing toward a protected exit.',
          educationalExplanation:
            'Conflicting cues—visible haze versus calm authority—frequently trigger decision paralysis, freezing occupants in transitional hallways.',
          recommendedPrinciple:
            'When cues conflict, move proactively toward a verified safe staging point or exit rather than stalling in corridors.',
          missedOpportunityNote:
            'Paused in the central corridor waiting for certainty instead of initiating protective movement.',
        },
        {
          id: 'opt-auth-consult-procedures',
          label: 'Independently verify posted emergency procedures and stairwell status',
          description:
            'Cross-check the Floor 07 Evacuation Map and verify whether Stairwell B is pressurized and clear.',
          focusLocation: 'stairwell_b',
          behaviouralTheme: 'personal_responsibility',
          isProactiveSafetyAction: true,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: 'node-convergence-lobby',
          consequenceSummary:
            'Independently verifying official posted guidance confirmed that visible smoke requires immediate stairwell egress regardless of informal reassurance.',
          educationalExplanation:
            'Posted building emergency plans and physical exit checks provide objective criteria that do not depend on one individual’s impression.',
          recommendedPrinciple:
            'Cross-check verbal reassurance against official posted procedures and physical egress conditions.',
        },
        {
          id: 'opt-auth-escalate-dispatch',
          label: 'Contact Emergency Control directly and urge nearby staff toward Stairwell B',
          description:
            'Use official emergency communication channels to report smoke presence and initiate movement.',
          behaviouralTheme: 'personal_responsibility',
          isProactiveSafetyAction: true,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: 'node-convergence-lobby',
          consequenceSummary:
            'Direct escalation to Emergency Control bypassed informal bottlenecks and started orderly movement toward Stairwell B.',
          educationalExplanation:
            'Recognized emergency protocols empower any occupant to report active smoke and begin evacuation without waiting for management sign-off.',
          recommendedPrinciple:
            'Any occupant witnessing smoke or fire cues has authority and responsibility to alert emergency channels and evacuate.',
        },
      ],
      timeoutFallbackOptionId: 'opt-auth-defer-paralysis',
    },

    'node-convergence-lobby': {
      id: 'node-convergence-lobby',
      phase: 'CONVERGENCE',
      phaseLabel: '04 // GROUP CONFORMITY & DISPATCH',
      location: 'central_lobby',
      locationLabel: 'FL-07 · ELEVATOR BANK & EGRESS JUNCTION',
      timeLimitSeconds: 25,
      scriptedDangerLevel: 76,
      conditions: {
        smokeDensity: 0.62,
        visibility: 0.54,
        alarmState: 'active',
        lightingMode: 'emergency_amber',
        airQualityWarning: true,
        elevatorLocked: true,
      },
      situationBrief:
        'General alarm tones activate across Floor 07. Near the central elevator bank, four coworkers cluster around the call buttons waiting for a lift. Emergency Dispatch broadcasts a clear verification notice.',
      whatUserKnew:
        'Full building alarm is active, smoke visibility is reduced, coworkers are crowding the elevator lobby, and Sector 07 Dispatch explicitly directs stairwell egress.',
      dialogue: {
        id: 'dlg-dispatch-alert',
        speakerName: 'Sector 07 Dispatch',
        speakerTitle: 'Emergency Control Desk · Verified Channel',
        role: 'emergency_personnel',
        toneLabel: 'DIRECT / PROCEDURAL',
        isFictionalDialogue: true,
        line: '“Smoke detector confirmation on Floor 07 North Riser. Elevators are recalling to ground. Proceed immediately to Stairwell B—do not stop for belongings.”',
      },
      options: [
        {
          id: 'opt-conv-follow-elevators',
          label: 'Join the group waiting at the central elevator bank',
          description: 'Stay with your coworkers near the familiar main elevators.',
          focusLocation: 'central_lobby',
          behaviouralTheme: 'social_conformity',
          isProactiveSafetyAction: false,
          isProtocolDeviation: true,
          authorityCompliance: false,
          nextNodeId: 'node-egress-threshold',
          consequenceSummary:
            'Following the crowd toward recalled elevators placed you in a non-viable egress bottleneck while smoke darkened the lobby.',
          educationalExplanation:
            'Social conformity pulls individuals toward familiar group routes even when posted rules forbid them. Elevator shafts can channel smoke and trap occupants if power fails or fire recall locks the doors.',
          recommendedPrinciple:
            'Never use or wait at elevators during a fire or smoke alarm, regardless of how many coworkers gather there.',
          missedOpportunityNote:
            'Followed group conformity toward recalled elevators instead of protected Stairwell B.',
        },
        {
          id: 'opt-conv-retrieve-bag',
          label: 'Step back to your workstation briefly to grab your laptop and coat',
          description: 'Take a quick detour to secure personal and work devices before exiting.',
          focusLocation: 'north_wing_desks',
          behaviouralTheme: 'normalcy_bias',
          isProactiveSafetyAction: false,
          isProtocolDeviation: true,
          authorityCompliance: false,
          nextNodeId: 'node-egress-threshold',
          consequenceSummary:
            'Detouring back toward the North Wing desks spent valuable clear-egress seconds in worsening smoke visibility.',
          educationalExplanation:
            'Retrieving belongings is one of the most common causes of avoidable evacuation delay. Smoke conditions can double in density within tens of seconds.',
          recommendedPrinciple:
            'Leave personal belongings behind during an active fire or smoke evacuation.',
          missedOpportunityNote:
            'Returned toward the workspace for belongings after active alarm confirmation.',
        },
        {
          id: 'opt-conv-stairwell-direct',
          label: 'Call out clearly to coworkers and move directly into Stairwell B',
          description:
            'Follow dispatch instructions, redirect nearby staff away from elevators, and enter the protected stairwell.',
          focusLocation: 'stairwell_b',
          behaviouralTheme: 'personal_responsibility',
          isProactiveSafetyAction: true,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: 'node-egress-threshold',
          consequenceSummary:
            'Moving directly into pressurized Stairwell B while redirecting colleagues broke group conformity around the elevator lobby.',
          educationalExplanation:
            'Visible, decisive movement toward a marked fire exit often breaks crowd inertia and guides hesitant colleagues toward protected egress.',
          recommendedPrinciple:
            'Commit immediately to the nearest unobstructed fire-rated stairwell and verbally redirect others away from elevators.',
        },
      ],
      timeoutFallbackOptionId: 'opt-conv-follow-elevators',
    },

    'node-egress-threshold': {
      id: 'node-egress-threshold',
      phase: 'EGRESS_THRESHOLD',
      phaseLabel: '05 // STAIRWELL THRESHOLD',
      location: 'stairwell_b',
      locationLabel: 'FL-07 · STAIRWELL B LANDING',
      timeLimitSeconds: 20,
      scriptedDangerLevel: 88,
      conditions: {
        smokeDensity: 0.74,
        visibility: 0.48,
        alarmState: 'active',
        lightingMode: 'emergency_amber',
        airQualityWarning: true,
        elevatorLocked: true,
      },
      situationBrief:
        'You reach the pressurized Stairwell B threshold. Smoke trails into the landing behind you while Maya Lin steps through last, holding the heavy fire door ajar to look back down the corridor.',
      whatUserKnew:
        'At Stairwell B fire door threshold; smoke is entering from the corridor while a colleague holds the fire door open.',
      dialogue: {
        id: 'dlg-maya-threshold',
        speakerName: 'Maya Lin',
        speakerTitle: 'Senior Operations Analyst · Floor 07',
        role: 'colleague',
        toneLabel: 'URGENT / UNCERTAIN',
        isFictionalDialogue: true,
        line: '“Should we prop the door open in case Arthur or the others are still coming behind us?”',
      },
      options: [
        {
          id: 'opt-egress-close-door',
          label: 'Close the fire door firmly and descend to the assembly point to report status',
          description:
            'Keep the stairwell smoke-free by allowing the rated door to latch, and relay remaining Floor 07 headcount outside.',
          behaviouralTheme: 'personal_responsibility',
          isProactiveSafetyAction: true,
          isProtocolDeviation: false,
          authorityCompliance: false,
          nextNodeId: null,
          consequenceSummary:
            'Closing the rated fire door preserved stairwell pressurization for everyone descending while relaying accurate location data to responders.',
          educationalExplanation:
            'Propping open a fire-rated stairwell door compromises pressurization and allows smoke to fill the vertical escape route for upper floors. Doors remain openable from the corridor side for trailing occupants.',
          recommendedPrinciple:
            'Always keep fire-rated stairwell doors closed—never wedge or prop them open during an evacuation.',
        },
        {
          id: 'opt-egress-prop-door',
          label: 'Wedge the stairwell door open so lagging coworkers can see the light',
          description: 'Leave the fire door propped open while descending the stairs.',
          behaviouralTheme: 'social_conformity',
          isProactiveSafetyAction: false,
          isProtocolDeviation: true,
          authorityCompliance: false,
          nextNodeId: null,
          consequenceSummary:
            'Propping the fire door open allowed corridor smoke to enter the stairwell enclosure, degrading visibility for upper-floor evacuees.',
          educationalExplanation:
            'While intended to help trailing coworkers, wedging a fire door defeats compartmentalization and contaminates the protected stairwell shaft.',
          recommendedPrinciple:
            'Never prop open fire doors; trailing occupants can push the crash bar without compromising stairwell safety.',
          missedOpportunityNote:
            'Allowed the fire-rated stairwell door to remain propped open under smoke conditions.',
        },
      ],
      timeoutFallbackOptionId: 'opt-egress-close-door',
    },
  },
};
