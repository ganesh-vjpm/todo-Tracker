// Deep link config â€” maps notification taps to screens (NOTIF-06)
export const linking = {
  prefixes: ["dotrack://"],
  config: {
    screens: {
      Main: {
        screens: {
          "My Todos": {
            screens: {
              TodoDetail: "todo/:id",
              CheckIn: "todo/:id/checkin",
              Overdue: "todo/:id/overdue",
            },
          },
        },
      },
    },
  },
};
