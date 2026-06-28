/**
 * Extended Google Apps Script for VOV Event Attendance Management
 *
 * DEPLOYMENT:
 * 1. Open Google Apps Script editor bound to your spreadsheet
 * 2. Paste this entire file as Code.gs
 * 3. Deploy > New deployment > Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Copy the deployment URL to your React .env as VITE_API_URL
 *
 * SETUP STAFF SHEET:
 * Run initializeStaffSheet() once from the script editor to create
 * default admin account (username: admin, password: admin123)
 * Change the password immediately after first login.
 */

const SPREADSHEET_ID = "1xUy_9RuWPQPfxX93LKYEvqZtL6UEQ8djgOEtt36wJHA";

const ATTENDEES_SHEET = "Attendees";
const STAFF_SHEET = "Staff";
const ACTIVITY_LOG_SHEET = "ActivityLog";

// Original registration headers (preserved for compatibility)
const BASE_ATTENDEE_HEADERS = [
  "ID", "Timestamp", "Full Name", "Phone", "Email", "Gender",
  "County", "Town", "Church Name", "Church Location",
  "Position", "Attendance Type", "Notes"
];

// New attendance columns (appended if missing)
const ATTENDANCE_HEADERS = [
  "Attendance Status",
  "Check-in Time",
  "Checked In By",
  "Attendance Date",
  "Organization"
];

const STAFF_HEADERS = ["Name", "Username", "Password", "Role"];

// ======================
// UTILITIES
// ======================

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSpreadsheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getSheet(sheetName) {
  return getSpreadsheet().getSheetByName(sheetName);
}

function createSheetIfNotExists(sheetName, headers) {
  let sheet = getSheet(sheetName);
  if (!sheet) {
    sheet = getSpreadsheet().insertSheet(sheetName);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Hash password using SHA-256 (Apps Script built-in)
 */
function hashPassword(password) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(password || "")
  );
  return digest.map(function (b) {
    return ("0" + (b & 0xff).toString(16)).slice(-2);
  }).join("");
}

/**
 * Generate a simple session token
 */
function generateToken(username) {
  const payload = username + ":" + new Date().getTime() + ":" + Math.random();
  return Utilities.base64Encode(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, payload)
      .map(function (b) { return String.fromCharCode(b & 0xff); })
      .join("")
  );
}

/**
 * Store active sessions in Script Properties (lightweight session store)
 */
function storeSession(token, userData) {
  const props = PropertiesService.getScriptProperties();
  props.setProperty("session_" + token, JSON.stringify(userData));
}

function getSession(token) {
  if (!token) return null;
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty("session_" + token);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function getStaffName(token) {
  const session = getSession(token);
  return session ? session.name : "Staff";
}

function requireAuth(token) {
  // Auth disabled — endpoints are open; kept for optional future use
  return { name: getStaffName(token), role: "Staff" };
}

function normalizeStr(val) {
  return String(val || "").trim().toLowerCase();
}

function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

/**
 * Ensure attendance columns exist on Attendees sheet without breaking existing data
 */
function ensureAttendanceColumns() {
  const sheet = createSheetIfNotExists(ATTENDEES_SHEET, BASE_ATTENDEE_HEADERS);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const existing = headers.map(function (h) { return String(h).trim(); });

  ATTENDANCE_HEADERS.forEach(function (col) {
    if (existing.indexOf(col) === -1) {
      const nextCol = sheet.getLastColumn() + 1;
      sheet.getRange(1, nextCol).setValue(col).setFontWeight("bold");
    }
  });

  return sheet;
}

function getAttendeeHeaders(sheet) {
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map(function (h) { return String(h).trim(); });
}

function headerIndex(headers, name) {
  return headers.indexOf(name);
}

function rowToAttendee(headers, row, rowIndex) {
  function val(name) {
    const idx = headerIndex(headers, name);
    return idx >= 0 ? String(row[idx] || "") : "";
  }

  return {
    rowIndex: rowIndex,
    id: val("ID"),
    timestamp: val("Timestamp"),
    fullName: val("Full Name"),
    phone: val("Phone"),
    email: val("Email"),
    gender: val("Gender"),
    county: val("County"),
    town: val("Town"),
    churchName: val("Church Name"),
    churchLocation: val("Church Location"),
    position: val("Position"),
    registrationType: val("Attendance Type"),
    notes: val("Notes"),
    attendanceStatus: val("Attendance Status"),
    checkInTime: val("Check-in Time"),
    checkedInBy: val("Checked In By"),
    attendanceDate: val("Attendance Date"),
    organization: val("Organization") || val("Church Name")
  };
}

function isCheckedIn(attendee) {
  const status = normalizeStr(attendee.attendanceStatus);
  return status === "present" || status === "checked in" || !!attendee.checkInTime;
}

function logActivity(action, details, staffName) {
  const sheet = createSheetIfNotExists(ACTIVITY_LOG_SHEET, [
    "Timestamp", "Action", "Details", "Staff"
  ]);
  sheet.appendRow([new Date().toISOString(), action, details, staffName || ""]);
}

// ======================
// GET HANDLER
// ======================

function doGet(e) {
  try {
    const action = e.parameter.action || "";
    const token = e.parameter.token || "";

    switch (action) {
      // --- Original endpoints (public registration) ---
      case "attendees":
        return jsonResponse(getAttendees());
      case "partners":
        return jsonResponse(getPartners());
      case "analytics":
        return jsonResponse(getAnalytics());
      case "checkDuplicate":
        return jsonResponse(checkDuplicate(e.parameter.phone, e.parameter.email));

      // --- Attendance endpoints (open — no login required) ---
      case "searchAttendee":
        return jsonResponse(searchAttendee(e.parameter.q || ""));
      case "dashboardStats":
        return jsonResponse({ success: true, data: getDashboardStats() });
      case "attendanceReport":
        return jsonResponse({ success: true, data: getAttendanceReport() });
      case "getAttendance":
        return jsonResponse(getAttendanceList(e.parameter));
      case "exportData":
        return jsonResponse(exportData(e.parameter));
      case "recentCheckIns":
        return jsonResponse({ success: true, data: getRecentCheckIns(20) });

      // --- Mutations via GET (GAS Web Apps convert POST→GET on redirect) ---
      case "checkIn":
        return jsonResponse(markAttendance({
          token: token,
          rowIndex: e.parameter.rowIndex,
          id: e.parameter.id || ""
        }));
      case "walkIn":
        return jsonResponse(registerWalkInFromParams(token, e.parameter));
      case "initialize":
        return jsonResponse(initializeSystem());

      default:
        return jsonResponse({ success: false, message: "Unknown action" });
    }
  } catch (err) {
    return jsonResponse({ success: false, message: String(err.message || err) });
  }
}

// ======================
// POST HANDLER
// ======================

function doPost(e) {
  try {
    // GAS Web Apps often receive POST as GET after redirect — parse both formats
    var data = {};
    if (e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    } else if (e.parameter && e.parameter.payload) {
      data = JSON.parse(e.parameter.payload);
    } else {
      data = e.parameter || {};
    }

    const action = data.action || "";

    switch (action) {
      // --- Original endpoints ---
      case "attendee":
        return jsonResponse(addAttendee(data));
      case "partner":
        return jsonResponse(addPartner(data));

      // --- Attendance endpoints ---
      case "login":
        return jsonResponse(staffLogin(data.username, data.password));
      case "checkIn":
        return jsonResponse(markAttendance(data));
      case "walkIn":
        return jsonResponse(registerWalkIn(data));
      case "initialize":
        return jsonResponse(initializeSystem());

      default:
        return jsonResponse({ success: false, message: "Unknown action" });
    }
  } catch (err) {
    return jsonResponse({ success: false, message: String(err.message || err) });
  }
}

// ======================
// STAFF AUTHENTICATION
// ======================

function staffLogin(username, password) {
  const sheet = getSheet(STAFF_SHEET);
  if (!sheet || sheet.getLastRow() < 2) {
    return { success: false, message: "Staff sheet not configured. Run initializeSystem()." };
  }

  const rows = sheet.getDataRange().getValues();
  const headers = rows[0].map(function (h) { return String(h).trim(); });
  const userIdx = headers.indexOf("Username");
  const passIdx = headers.indexOf("Password");
  const nameIdx = headers.indexOf("Name");
  const roleIdx = headers.indexOf("Role");

  const normalizedUser = normalizeStr(username);
  const hashedInput = hashPassword(password);

  for (let i = 1; i < rows.length; i++) {
    if (normalizeStr(rows[i][userIdx]) === normalizedUser) {
      const storedPass = String(rows[i][passIdx] || "");
      // Support both hashed and plain-text passwords during migration
      const valid = storedPass === hashedInput || storedPass === String(password || "");
      if (!valid) {
        return { success: false, message: "Invalid username or password" };
      }

      const user = {
        name: String(rows[i][nameIdx] || ""),
        username: String(rows[i][userIdx] || ""),
        role: String(rows[i][roleIdx] || "Staff")
      };

      const token = generateToken(user.username);
      storeSession(token, user);

      return { success: true, token: token, user: user };
    }
  }

  return { success: false, message: "Invalid username or password" };
}

/**
 * Run once to set up Staff sheet and attendance columns
 */
function initializeSystem() {
  ensureAttendanceColumns();

  const staffSheet = createSheetIfNotExists(STAFF_SHEET, STAFF_HEADERS);
  if (staffSheet.getLastRow() < 2) {
    staffSheet.appendRow([
      "Administrator",
      "admin",
      hashPassword("admin123"),
      "Admin"
    ]);
  }

  createSheetIfNotExists(ACTIVITY_LOG_SHEET, ["Timestamp", "Action", "Details", "Staff"]);

  return {
    success: true,
    message: "System initialized. Default login: admin / admin123"
  };
}

function initializeStaffSheet() {
  return initializeSystem();
}

// ======================
// DUPLICATE CHECK (original)
// ======================

function checkDuplicate(phone, email) {
  const sheet = ensureAttendanceColumns();
  if (!sheet || sheet.getLastRow() < 2) {
    return { success: true, isDuplicate: false };
  }

  const rows = sheet.getDataRange().getValues();
  const headers = getAttendeeHeaders(sheet);
  const phoneIndex = headerIndex(headers, "Phone");
  const emailIndex = headerIndex(headers, "Email");

  const normalizedPhone = normalizePhone(phone);
  const normalizedEmail = normalizeStr(email);

  for (let i = 1; i < rows.length; i++) {
    const rowPhone = normalizePhone(rows[i][phoneIndex]);
    const rowEmail = normalizeStr(rows[i][emailIndex]);

    if ((normalizedPhone && rowPhone === normalizedPhone) ||
        (normalizedEmail && rowEmail === normalizedEmail)) {
      return {
        success: true,
        isDuplicate: true,
        message: "Phone or email already registered"
      };
    }
  }

  return { success: true, isDuplicate: false };
}

// ======================
// ADD ATTENDEE (original - preserved)
// ======================

function addAttendee(data) {
  const sheet = ensureAttendanceColumns();

  const duplicate = checkDuplicate(data.phone, data.email);
  if (duplicate.isDuplicate) {
    return duplicate;
  }

  const id = "VOV-" + Date.now();

  const headers = getAttendeeHeaders(sheet);
  const row = new Array(headers.length).fill("");

  function setCol(name, value) {
    const idx = headerIndex(headers, name);
    if (idx >= 0) row[idx] = value;
  }

  setCol("ID", id);
  setCol("Timestamp", new Date().toISOString());
  setCol("Full Name", data.fullName || "");
  setCol("Phone", data.phone || "");
  setCol("Email", data.email || "");
  setCol("Gender", data.gender || "");
  setCol("County", data.county || "");
  setCol("Town", data.town || "");
  setCol("Church Name", data.churchName || "");
  setCol("Church Location", data.churchLocation || "");
  setCol("Position", data.position || "");
  setCol("Attendance Type", data.attendanceType || "");
  setCol("Notes", data.notes || "");
  setCol("Organization", data.churchName || data.organization || "");

  sheet.appendRow(row);

  return {
    success: true,
    message: "Registration submitted",
    id: id,
    isDuplicate: false
  };
}

// ======================
// SEARCH ATTENDEE
// ======================

function searchAttendee(query) {
  const sheet = ensureAttendanceColumns();
  if (!sheet || sheet.getLastRow() < 2) {
    return { success: true, data: [] };
  }

  const q = normalizeStr(query);
  const qPhone = normalizePhone(query);
  if (!q && !qPhone) {
    return { success: true, data: [] };
  }

  const rows = sheet.getDataRange().getValues();
  const headers = getAttendeeHeaders(sheet);
  const results = [];

  for (let i = 1; i < rows.length; i++) {
    const attendee = rowToAttendee(headers, rows[i], i + 1);
    const name = normalizeStr(attendee.fullName);
    const phone = normalizePhone(attendee.phone);
    const email = normalizeStr(attendee.email);
    const id = normalizeStr(attendee.id);

    const match =
      (qPhone && phone.indexOf(qPhone) !== -1) ||
      (q && name.indexOf(q) !== -1) ||
      (q && email.indexOf(q) !== -1) ||
      (q && id.indexOf(q) !== -1);

    if (match) {
      results.push(attendee);
    }

    if (results.length >= 20) break;
  }

  return { success: true, data: results };
}

// ======================
// MARK ATTENDANCE (CHECK-IN)
// ======================

function markAttendance(data) {
  const staffName = getStaffName(data.token);
  const sheet = ensureAttendanceColumns();
  const headers = getAttendeeHeaders(sheet);
  const rows = sheet.getDataRange().getValues();

  let rowIndex = parseInt(data.rowIndex, 10);
  const id = String(data.id || "").trim();

  // Find row by registration ID first (most reliable)
  if (id) {
    const idIdx = headerIndex(headers, "ID");
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][idIdx]).trim() === id) {
        rowIndex = i + 1;
        break;
      }
    }
  }

  if (!rowIndex || rowIndex < 2 || rowIndex > rows.length) {
    return { success: false, message: "Attendee not found" };
  }

  const row = rows[rowIndex - 1];
  const attendee = rowToAttendee(headers, row, rowIndex);

  if (isCheckedIn(attendee)) {
    return {
      success: false,
      message: "Already checked in",
      data: attendee
    };
  }

  const now = new Date();
  const isoNow = now.toISOString();

  function setCell(name, value) {
    const idx = headerIndex(headers, name);
    if (idx >= 0) {
      sheet.getRange(rowIndex, idx + 1).setValue(value);
    }
  }

  setCell("Attendance Status", "Present");
  setCell("Check-in Time", isoNow);
  setCell("Checked In By", staffName);
  setCell("Attendance Date", Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyy-MM-dd"));

  logActivity("CHECK_IN", attendee.fullName + " (" + attendee.id + ")", staffName);

  const freshRows = sheet.getDataRange().getValues();
  const updatedAttendee = rowToAttendee(headers, freshRows[rowIndex - 1], rowIndex);
  return {
    success: true,
    message: "Checked in successfully",
    data: updatedAttendee
  };
}

// ======================
// WALK-IN REGISTRATION
// ======================

/** Build walk-in payload from GET query parameters */
function registerWalkInFromParams(token, params) {
  return registerWalkIn({
    token: token,
    fullName: params.fullName || "",
    phone: params.phone || "",
    email: params.email || "",
    organization: params.organization || "",
    category: params.category || "",
    notes: params.notes || ""
  });
}

function registerWalkIn(data) {
  const staffName = getStaffName(data.token);
  const sheet = ensureAttendanceColumns();

  // Prevent duplicates
  const duplicate = checkDuplicate(data.phone, data.email);
  if (duplicate.isDuplicate) {
    return { success: false, message: "Attendee already registered. Search to check them in.", isDuplicate: true };
  }

  const id = "VOV-WI-" + Date.now();
  const now = new Date();
  const isoNow = now.toISOString();
  const headers = getAttendeeHeaders(sheet);
  const row = new Array(headers.length).fill("");

  function setCol(name, value) {
    const idx = headerIndex(headers, name);
    if (idx >= 0) row[idx] = value;
  }

  setCol("ID", id);
  setCol("Timestamp", isoNow);
  setCol("Full Name", data.fullName || "");
  setCol("Phone", data.phone || "");
  setCol("Email", data.email || "");
  setCol("Attendance Type", "Walk-in");
  setCol("Notes", data.notes || "");
  setCol("Organization", data.organization || "");
  setCol("Attendance Status", "Present");
  setCol("Check-in Time", isoNow);
  setCol("Checked In By", staffName);
  setCol("Attendance Date", Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyy-MM-dd"));

  // Map category to position or notes if provided
  if (data.category) {
    setCol("Position", data.category);
  }

  sheet.appendRow(row);

  logActivity("WALK_IN", data.fullName + " (" + id + ")", staffName);

  const newRowIndex = sheet.getLastRow();
  const newRow = sheet.getRange(newRowIndex, 1, 1, headers.length).getValues()[0];

  return {
    success: true,
    message: "Walk-in registered and checked in",
    id: id,
    data: rowToAttendee(headers, newRow, newRowIndex)
  };
}

// ======================
// DASHBOARD STATISTICS
// ======================

function getAllAttendees() {
  const sheet = ensureAttendanceColumns();
  if (!sheet || sheet.getLastRow() < 2) return [];

  const rows = sheet.getDataRange().getValues();
  const headers = getAttendeeHeaders(sheet);
  const attendees = [];

  for (let i = 1; i < rows.length; i++) {
    attendees.push(rowToAttendee(headers, rows[i], i + 1));
  }

  return attendees;
}

function getDashboardStats() {
  const attendees = getAllAttendees();
  const total = attendees.length;
  const checkedIn = attendees.filter(isCheckedIn);
  const walkIns = attendees.filter(function (a) {
    return normalizeStr(a.registrationType) === "walk-in";
  });
  const remaining = total - checkedIn.length;
  const percentage = total > 0 ? Math.round((checkedIn.length / total) * 100) : 0;

  return {
    totalRegistrations: total,
    totalCheckedIn: checkedIn.length,
    walkIns: walkIns.length,
    remaining: remaining,
    attendancePercentage: percentage,
    recentCheckIns: getRecentCheckIns(10)
  };
}

function getRecentCheckIns(limit) {
  const attendees = getAllAttendees()
    .filter(function (a) { return isCheckedIn(a); })
    .sort(function (a, b) {
      return new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime();
    })
    .slice(0, limit || 10);

  return attendees.map(function (a) {
    return {
      id: a.id,
      fullName: a.fullName,
      phone: a.phone,
      checkInTime: a.checkInTime,
      checkedInBy: a.checkedInBy,
      registrationType: a.registrationType
    };
  });
}

// ======================
// ATTENDANCE LIST (paginated)
// ======================

function getAttendanceList(params) {
  params = params || {};
  const page = parseInt(params.page, 10) || 1;
  const pageSize = parseInt(params.pageSize, 10) || 25;
  const search = normalizeStr(params.search || "");
  const statusFilter = normalizeStr(params.status || "");
  const typeFilter = normalizeStr(params.registrationType || "");
  const sortBy = params.sortBy || "fullName";
  const sortDir = params.sortDir || "asc";

  let attendees = getAllAttendees();

  if (search) {
    attendees = attendees.filter(function (a) {
      return normalizeStr(a.fullName).indexOf(search) !== -1 ||
        normalizePhone(a.phone).indexOf(normalizePhone(search)) !== -1 ||
        normalizeStr(a.email).indexOf(search) !== -1 ||
        normalizeStr(a.id).indexOf(search) !== -1;
    });
  }

  if (statusFilter) {
    attendees = attendees.filter(function (a) {
      const checked = isCheckedIn(a);
      if (statusFilter === "present") return checked;
      if (statusFilter === "absent") return !checked;
      return normalizeStr(a.attendanceStatus) === statusFilter;
    });
  }

  if (typeFilter) {
    attendees = attendees.filter(function (a) {
      return normalizeStr(a.registrationType) === typeFilter;
    });
  }

  // Sort (avoid localeCompare — not reliable in all Apps Script runtimes)
  attendees.sort(function (a, b) {
    const fieldMap = {
      fullName: "fullName",
      phone: "phone",
      email: "email",
      registrationType: "registrationType",
      attendanceStatus: "attendanceStatus",
      checkInTime: "checkInTime",
      checkedInBy: "checkedInBy"
    };
    const field = fieldMap[sortBy] || "fullName";
    const aVal = normalizeStr(a[field]);
    const bVal = normalizeStr(b[field]);
    const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortDir === "desc" ? -cmp : cmp;
  });

  const total = attendees.length;
  const totalPages = Math.ceil(total / pageSize) || 1;
  const start = (page - 1) * pageSize;
  const items = attendees.slice(start, start + pageSize);

  return {
    success: true,
    data: {
      items: items,
      total: total,
      page: page,
      pageSize: pageSize,
      totalPages: totalPages
    }
  };
}

// ======================
// ATTENDANCE REPORT
// ======================

function getAttendanceReport() {
  const attendees = getAllAttendees();
  const total = attendees.length;
  const present = attendees.filter(isCheckedIn);
  const walkIns = attendees.filter(function (a) {
    return normalizeStr(a.registrationType) === "walk-in";
  });
  const absent = total - present.length;
  const percentage = total > 0 ? Math.round((present.length / total) * 100) : 0;

  // By registration type
  const typeMap = {};
  attendees.forEach(function (a) {
    const type = a.registrationType || "Unknown";
    if (!typeMap[type]) typeMap[type] = { type: type, count: 0, present: 0 };
    typeMap[type].count++;
    if (isCheckedIn(a)) typeMap[type].present++;
  });

  // By county
  const countyMap = {};
  attendees.forEach(function (a) {
    const county = a.county || "Unknown";
    if (!countyMap[county]) countyMap[county] = { county: county, count: 0, present: 0 };
    countyMap[county].count++;
    if (isCheckedIn(a)) countyMap[county].present++;
  });

  // Hourly check-ins
  const hourMap = {};
  present.forEach(function (a) {
    if (!a.checkInTime) return;
    const d = new Date(a.checkInTime);
    const hour = Utilities.formatDate(d, Session.getScriptTimeZone(), "HH:00");
    hourMap[hour] = (hourMap[hour] || 0) + 1;
  });

  const hourlyCheckIns = Object.keys(hourMap).sort().map(function (h) {
    return { hour: h, count: hourMap[h] };
  });

  return {
    totalRegistered: total,
    present: present.length,
    walkIns: walkIns.length,
    absent: absent,
    attendancePercentage: percentage,
    byRegistrationType: Object.values(typeMap),
    byCounty: Object.values(countyMap),
    hourlyCheckIns: hourlyCheckIns
  };
}

// ======================
// EXPORT DATA
// ======================

function exportData(params) {
  const result = getAttendanceList(Object.assign({}, params, { page: 1, pageSize: 100000 }));
  if (!result.success || !result.data) {
    return { success: false, message: "Failed to export data" };
  }
  return {
    success: true,
    data: result.data.items || []
  };
}

// ======================
// ORIGINAL ENDPOINTS (preserved)
// ======================

function getAttendees() {
  return { success: true, data: getAllAttendees() };
}

function addPartner(data) {
  return { success: true, message: "Partner feature coming soon" };
}

function getPartners() {
  return { success: true, data: [] };
}

function getAnalytics() {
  const stats = getDashboardStats();
  return {
    success: true,
    data: {
      totalAttendees: stats.totalRegistrations,
      totalCheckedIn: stats.totalCheckedIn,
      walkIns: stats.walkIns,
      attendancePercentage: stats.attendancePercentage
    }
  };
}
