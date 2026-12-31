//! Growing Up • native timeline and face comparison engine. No external crates.
//! The media adapter validates dates, array layouts and lengths before entry.

// Date arguments use YYYYMMDD. End-of-month birthdays clamp to the last day.
#[no_mangle]
pub extern "C" fn gu_months(birth: i32, photo: i32) -> i32 {
    if photo < birth {
        return -1;
    }
    let year: i32 = photo / 10000;
    let month: i32 = (photo / 100) % 100;
    let mut day: i32 = birth % 100;
    let mut last: i32 = 31;
    if month == 2 {
        last = 28;
        if year % 4 == 0 && (year % 100 != 0 || year % 400 == 0) {
            last = 29;
        }
    }
    if month == 4 || month == 6 || month == 9 || month == 11 {
        last = 30;
    }
    if day > last {
        day = last;
    }
    let mut months: i32 = 12 * (year - birth / 10000) + month - (birth / 100) % 100;
    if photo % 100 < day {
        months -= 1;
    }
    return months;
}

// Each row holds one L2-normalized face embedding. Score each candidate by
// its strongest similarity to a reference. Require a clear lead in groups.
// Safety: read n*width / count*width doubles, write n scores.
#[no_mangle]
pub unsafe extern "C" fn gu_match(rows: *const f64, refs: *const f64, n: i32, count: i32, width: i32, scores: *mut f64, threshold: f64, gap: f64) -> i32 {
    let mut first: f64 = -2.0;
    let mut second: f64 = -2.0;
    let mut best: i32 = -1;
    let mut i: i32 = 0;
    while i < n {
        let mut top: f64 = -2.0;
        let mut j: i32 = 0;
        while j < count {
            let mut dot: f64 = 0.0;
            let mut k: i32 = 0;
            while k < width {
                dot += *rows.offset((i * width + k) as isize) * *refs.offset((j * width + k) as isize);
                k += 1;
            }
            if dot > top {
                top = dot;
            }
            j += 1;
        }
        *scores.offset((i) as isize) = top;
        if top > first {
            second = first;
            first = top;
            best = i;
        } else if top > second {
            second = top;
        }
        i += 1;
    }
    if first < threshold || first - second < gap {
        return -1;
    }
    return best;
}

// Dynamic programming over up to 25 alternatives per period. A forced photo
// forms a step on its own. Preserve the earlier app's exact tie-breaking rules.
// Safety: offsets defines steps+1 boundaries for nonempty groups of 6-double
// rows. Provide one value/link per row and one output index per group.
#[no_mangle]
pub unsafe extern "C" fn gu_path(rows: *const f64, offsets: *const i32, steps: i32, value: *mut f64, link: *mut i32, output: *mut i32) {
    let mut t: i32 = 0;
    let mut winner: i32 = 0;
    while t < steps {
        let start: i32 = *offsets.offset((t) as isize);
        let end: i32 = *offsets.offset((t + 1) as isize);
        let mut i: i32 = start;
        winner = start;
        while i < end {
            let score: f64 = *rows.offset((6 * i) as isize);
            let mut total: f64 = score;
            let mut parent: i32 = -1;
            if t > 0 {
                let mut j: i32 = *offsets.offset((t - 1) as isize);
                while j < start {
                    let mut cost: f64 = 0.0;
                    if *rows.offset((6 * i + 1) as isize) > 0.0 && *rows.offset((6 * j + 1) as isize) > 0.0 {
                        let mut k: i32 = 2;
                        while k < 6 {
                            let mut weight: f64 = 35.0;
                            if k == 3 {
                                weight = 23.0;
                            }
                            if k == 4 {
                                weight = 31.0;
                            }
                            if k == 5 {
                                weight = 16.0;
                            }
                            let mut d: f64 = *rows.offset((6 * i + k) as isize) - *rows.offset((6 * j + k) as isize);
                            if d < 0.0 {
                                d = -d;
                            }
                            cost += d * weight;
                            k += 1;
                        }
                        if cost > 29.0 {
                            cost = 29.0;
                        }
                    }
                    let candidate: f64 = *value.offset((j) as isize) - cost + score;
                    if parent < 0 || candidate >= total {
                        parent = j;
                        total = candidate;
                    }
                    j += 1;
                }
            }
            *value.offset((i) as isize) = total;
            *link.offset((i) as isize) = parent;
            if total > *value.offset((winner) as isize) {
                winner = i;
            }
            i += 1;
        }
        t += 1;
    }
    while t > 0 {
        t -= 1;
        *output.offset((t) as isize) = winner;
        winner = *link.offset((winner) as isize);
    }
}
