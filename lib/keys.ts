export const keys = {
  student: (id: string) => `washroom:student:${id}`,
  studentToken: (token: string) => `washroom:student:token:${token}`,
  studentNumber: (number: string) => `washroom:student:number:${number}`,
  studentsIndex: "washroom:students:index",

  visit: (id: string) => `washroom:visit:${id}`,
  visitsIndex: "washroom:visits:index",
  studentVisits: (studentId: string) => `washroom:student:${studentId}:visits`,

  insideStudent: (studentId: string) => `washroom:inside:${studentId}`,
  insideIndex: "washroom:inside:index",

  commandQueue: (deviceId: string) => `washroom:door:${deviceId}:commands`,
  scanCooldown: (studentId: string) => `washroom:scan:${studentId}:cooldown`,

  completedCount: "washroom:stats:completed",
};
