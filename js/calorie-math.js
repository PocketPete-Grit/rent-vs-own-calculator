// Mifflin-St Jeor BMR. weightKg, heightCm, age in years, sex 'M'|'F'.
export function bmr({ sex, weightKg, heightCm, age }) {
    const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    return sex === 'M' ? base + 5 : base - 161;
}

export const ACTIVITY_LEVELS = [
    { id: 'sedentary',  label: 'Sedentary (little/no exercise)',          factor: 1.2  },
    { id: 'light',      label: 'Lightly active (1–3 days/week)',          factor: 1.375 },
    { id: 'moderate',   label: 'Moderately active (3–5 days/week)',       factor: 1.55 },
    { id: 'very',       label: 'Very active (6–7 days/week)',             factor: 1.725 },
    { id: 'extra',      label: 'Extra active (athlete / physical job)',   factor: 1.9  }
];

export function tdee(profile) {
    return bmr(profile) * profile.activityFactor;
}

// MET-based exercise calorie burn. weightKg, durationMin, met.
export function exerciseCalories({ met, weightKg, durationMin }) {
    return met * weightKg * (durationMin / 60);
}

export const MET_TABLE = [
    { id: 'walk_slow',   label: 'Walking, slow (2 mph)',  met: 2.8 },
    { id: 'walk',        label: 'Walking, brisk (3.5 mph)', met: 3.8 },
    { id: 'jog',         label: 'Jogging (5 mph)',         met: 8.0 },
    { id: 'run',         label: 'Running (6 mph)',         met: 9.8 },
    { id: 'run_fast',    label: 'Running, fast (8 mph)',   met: 11.8 },
    { id: 'cycle_light', label: 'Cycling, leisure',        met: 4.0 },
    { id: 'cycle',       label: 'Cycling, moderate',       met: 7.5 },
    { id: 'cycle_vig',   label: 'Cycling, vigorous',       met: 10.0 },
    { id: 'weights',     label: 'Weight training',         met: 5.0 },
    { id: 'yoga',        label: 'Yoga',                    met: 2.5 },
    { id: 'swim',        label: 'Swimming',                met: 8.0 },
    { id: 'hike',        label: 'Hiking',                  met: 6.0 },
    { id: 'elliptical',  label: 'Elliptical',              met: 5.0 },
    { id: 'basketball',  label: 'Basketball',              met: 6.5 },
    { id: 'soccer',      label: 'Soccer',                  met: 7.0 },
    { id: 'tennis',      label: 'Tennis',                  met: 7.0 },
    { id: 'dance',       label: 'Dance',                   met: 4.5 },
    { id: 'custom',      label: 'Custom (enter calories)', met: 0   }
];

// Minutes elapsed since local midnight today.
export function minutesSinceMidnight(now = new Date()) {
    return now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
}

// How many baseline calories the body has burned so far today.
export function baselineBurnSoFar(profile, now = new Date()) {
    const perMinute = tdee(profile) / 1440;
    return minutesSinceMidnight(now) * perMinute;
}

// Compute today's live snapshot.
export function snapshot(profile, log, now = new Date()) {
    const eaten = (log.food || []).reduce((s, f) => s + (Number(f.calories) || 0), 0);
    const exerciseBurn = (log.exercise || []).reduce((s, e) => s + (Number(e.calories) || 0), 0);
    const baseline = baselineBurnSoFar(profile, now);
    const burned = baseline + exerciseBurn;
    const net = eaten - burned;             // + surplus, − deficit
    const goal = tdee(profile);
    return { eaten, exerciseBurn, baseline, burned, net, goal };
}

export function unitsToMetric({ weight, weightUnit, height, heightUnit, heightInches }) {
    let weightKg = Number(weight);
    if (weightUnit === 'lb') weightKg = weightKg * 0.45359237;
    let heightCm = Number(height);
    if (heightUnit === 'in') {
        // height is feet, heightInches is inches
        heightCm = (Number(height) * 12 + Number(heightInches || 0)) * 2.54;
    }
    return { weightKg, heightCm };
}
