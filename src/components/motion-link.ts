import { motion } from "motion/react";
import type { AnchorHTMLAttributes, FunctionComponent } from "react";
import { Link } from "wouter";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; state?: unknown };

// Motion loses the union type of the Link props, so this names the props that the app uses.
export const MotionLink = motion.create(Link as FunctionComponent<Props>);
