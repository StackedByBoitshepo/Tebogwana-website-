import React from "react";
import { Composition, registerRoot } from "remotion";
import { StaffPortal } from "./StaffPortal";
import { LENGTH } from "./script";

registerRoot(() => (
  <Composition
    id="StaffPortal"
    component={StaffPortal}
    durationInFrames={LENGTH}
    fps={30}
    width={1920}
    height={1080}
  />
));
