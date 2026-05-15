import { AbsenceReason, Employee, RecurringAbsence, User } from "@/types";

const IMPORT_SOURCE = "E-Mails Perso crfc.xlsx";
const IMPORTED_AT = "2026-05-14T00:00:00.000Z";

type EmployeeSeedRow = Pick<
  Employee,
  "fullName" | "firstName" | "lastName" | "needsReview"
>;

const EMPLOYEE_ROWS: EmployeeSeedRow[] = [
  { fullName: "ABDOULRAMANE ABOU DJAFAR", firstName: "DJAFAR", lastName: "ABDOULRAMANE ABOU", needsReview: false },
  { fullName: "ABEGA Jean Charles", firstName: "Charles", lastName: "ABEGA JEAN", needsReview: false },
  { fullName: "ANDEGUE David", firstName: "David", lastName: "ANDEGUE", needsReview: false },
  { fullName: "AWOUMOU ETOGA Jean Marie", firstName: "Jean Marie", lastName: "AWOUMOU ETOGA", needsReview: false },
  { fullName: "BALLA NNANGA Regine", firstName: "Regine", lastName: "BALLA NNANGA", needsReview: false },
  { fullName: "BAMBOCK Francois", firstName: "Francois", lastName: "BAMBOCK", needsReview: false },
  { fullName: "BEKONO Michelle Laure", firstName: "Laure", lastName: "BEKONO MICHELLE", needsReview: false },
  { fullName: "BITJOKA Philippe Louis", firstName: "Louis", lastName: "BITJOKA PHILIPPE", needsReview: false },
  { fullName: "DILU SUMBU Veronique", firstName: "Veronique", lastName: "DILU SUMBU", needsReview: false },
  { fullName: "DINGONG A BOULL Jacques Duclos", firstName: "BOULL Jacques Duclos", lastName: "DINGONG A", needsReview: true },
  { fullName: "DOKEM Leslie", firstName: "Leslie", lastName: "DOKEM", needsReview: false },
  { fullName: "ESSIMI YANICK Durant", firstName: "Durant", lastName: "ESSIMI YANICK", needsReview: false },
  { fullName: "EZEMZE Florent", firstName: "Florent", lastName: "EZEMZE", needsReview: false },
  { fullName: "FONKEU Hypolite Myriam", firstName: "Myriam", lastName: "FONKEU HYPOLITE", needsReview: false },
  { fullName: "GWETH MBOCK Albert", firstName: "Albert", lastName: "GWETH MBOCK", needsReview: false },
  { fullName: "IKENG BINDO", firstName: "BINDO", lastName: "IKENG", needsReview: false },
  { fullName: "Ismael NDJIDDA", firstName: "NDJIDDA", lastName: "ISMAEL", needsReview: false },
  { fullName: "KAPSOU Majolie", firstName: "Majolie", lastName: "KAPSOU", needsReview: false },
  { fullName: "KOBEWO Abel", firstName: "Abel", lastName: "KOBEWO", needsReview: false },
  { fullName: "MAGNITOUO Yvonne", firstName: "Yvonne", lastName: "MAGNITOUO", needsReview: false },
  { fullName: "MANDIO BAMBOCK Martin Christian", firstName: "Martin Christian", lastName: "MANDIO BAMBOCK", needsReview: true },
  { fullName: "MBALLA ONGOLO Karl", firstName: "Karl", lastName: "MBALLA ONGOLO", needsReview: false },
  { fullName: "MBES Suzanne Ida", firstName: "Ida", lastName: "MBES SUZANNE", needsReview: false },
  { fullName: "MESSI AKINI Yves Bertrand", firstName: "Yves Bertrand", lastName: "MESSI AKINI", needsReview: true },
  { fullName: "NA'A MENFOUNG Olive", firstName: "Olive", lastName: "NA'A MENFOUNG", needsReview: false },
  { fullName: "NEKE MPONG Patrick Michel Ange", firstName: "Patrick Michel Ange", lastName: "NEKE MPONG", needsReview: true },
  { fullName: "NGO TONYE Debora", firstName: "Debora", lastName: "NGO TONYE", needsReview: false },
  { fullName: "NGONDI Chantal", firstName: "Chantal", lastName: "NGONDI", needsReview: false },
  { fullName: "NGUEFACK ATEUFACK Boris", firstName: "Boris", lastName: "NGUEFACK ATEUFACK", needsReview: false },
  { fullName: "NGUESSI DIFFO David Yvan", firstName: "David Yvan", lastName: "NGUESSI DIFFO", needsReview: true },
  { fullName: "NKOK Simon", firstName: "Simon", lastName: "NKOK", needsReview: false },
  { fullName: "NOUBISSIE Regine epouse EBODE", firstName: "epouse EBODE", lastName: "NOUBISSIE REGINE", needsReview: true },
  { fullName: "OLANG AMOUGUI Clarisse", firstName: "Clarisse", lastName: "OLANG AMOUGUI", needsReview: false },
  { fullName: "OMGBA AWA Joseph", firstName: "Joseph", lastName: "OMGBA AWA", needsReview: false },
  { fullName: "ONONO Valery", firstName: "Valery", lastName: "ONONO", needsReview: false },
  { fullName: "PEHM MAMA Mireille", firstName: "Mireille", lastName: "PEHM MAMA", needsReview: false },
  { fullName: "TCHOUFO TAKAM Karl", firstName: "Karl", lastName: "TCHOUFO TAKAM", needsReview: false },
  { fullName: "TONYE MVOGO Yves Mathieu", firstName: "Yves Mathieu", lastName: "TONYE MVOGO", needsReview: true },
  { fullName: "WOLIBWON A BETSEN Stephanie epouse BITJOKA", firstName: "BETSEN Stephanie epouse BITJOKA", lastName: "WOLIBWON A", needsReview: true },
  { fullName: "YASSI Andre Cedric", firstName: "Cedric", lastName: "YASSI ANDRE", needsReview: false },
  { fullName: "YONGA BAKALAG Simon Francois", firstName: "Simon Francois", lastName: "YONGA BAKALAG", needsReview: true },
];

export const DEFAULT_ADMIN_USER: User = {
  id: "crfc-admin-001",
  firstName: "Jean-Charles",
  lastName: "ABEGA",
  email: "admin@crfc.local",
  password: "Admin123!",
  jobTitle: "Charge du rapport journalier",
  role: "ADMIN",
  isActive: true,
  createdAt: "2026-05-14T00:00:00.000Z",
};

export const SEED_ABSENCE_REASONS: AbsenceReason[] = [
  "Maladie",
  "Conge",
  "Mission",
  "Permission",
  "Formation",
  "Deplacement",
  "Absence Injustifiee",
  "Autre",
].map((label, index) => ({
  id: `reason-${String(index + 1).padStart(2, "0")}`,
  label,
}));

export const DEFAULT_ABSENCE_REASON_LABEL = "Absence Injustifiee";

export const SEED_EMPLOYEES: Employee[] = EMPLOYEE_ROWS.map((row, index) => ({
  id: `emp-${String(index + 1).padStart(3, "0")}`,
  fullName: row.fullName,
  firstName: row.firstName,
  lastName: row.lastName,
  isActive: true,
  needsReview: row.needsReview,
  importSource: IMPORT_SOURCE,
  importedAt: IMPORTED_AT,
}));

export const SEED_RECURRING_ABSENCES: RecurringAbsence[] = [];
