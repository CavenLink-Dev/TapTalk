export interface MyPlanCapabilities {
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canReorder: boolean;
  canToggleReminders: boolean;
  canComplete: boolean;
}

export function getMyPlanCapabilities(caregiverLocked: boolean): MyPlanCapabilities {
  if (caregiverLocked) {
    return {
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canReorder: false,
      canToggleReminders: false,
      canComplete: true,
    };
  }
  return {
    canCreate: true,
    canEdit: true,
    canDelete: true,
    canReorder: true,
    canToggleReminders: true,
    canComplete: true,
  };
}
