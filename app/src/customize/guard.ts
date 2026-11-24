type LeaveGuard = (then: () => void) => void;

let leaveGuard: LeaveGuard | null = null;

export const setLeaveGuard = (guard: LeaveGuard | null) => {
  leaveGuard = guard;
};

export const guardLeave = (then: () => void) => (leaveGuard ? leaveGuard(then) : then());
