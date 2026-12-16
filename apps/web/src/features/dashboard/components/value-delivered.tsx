import { CircleDollarSignIcon, ClockIcon, MegaphoneIcon, StarIcon, WindIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
	Carousel,
	CarouselContent,
	CarouselItem,
	CarouselNext,
	CarouselPrevious,
} from "@/components/ui/carousel";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type Metric = {
	label: string;
	value?: string;
	unit?: string;
	locked?: boolean;
	icon: ReactNode;
	iconClass: string;
	valueClass?: string;
};

const METRICS: Metric[] = [
	{ label: "CO2 Prevented", value: "0.75", unit: "kg", icon: <WindIcon />, iconClass: "text-green-500", valueClass: "text-green-600" },
	{ label: "Saving Time", value: "6", unit: "hours", icon: <ClockIcon />, iconClass: "text-blue-500" },
	{ label: "Looking Professional", value: "94%", unit: "issuers", icon: <StarIcon />, iconClass: "text-teal-500" },
	{ label: "Boosting Brand Awareness", value: "2.42", unit: "views per share", icon: <MegaphoneIcon />, iconClass: "text-purple-500" },
	{ label: "Generating Leads", locked: true, icon: <CircleDollarSignIcon />, iconClass: "text-orange-500" },
];

export function ValueDelivered() {
	return (
		<Carousel opts={{ align: "start" }} className="flex flex-col gap-3" aria-labelledby="value-delivered-heading">
			<div className="flex items-center justify-between">
				<h2 id="value-delivered-heading" className="text-lg font-semibold">
					Value Delivered
				</h2>
				<div className="flex gap-2">
					<CarouselPrevious className="static translate-y-0" />
					<CarouselNext className="static translate-y-0" />
				</div>
			</div>
			<CarouselContent className="py-1">
				{METRICS.map((m) => (
					<CarouselItem key={m.label} className="basis-full sm:basis-1/2 lg:basis-1/4">
						<Tooltip>
							<TooltipTrigger render={<Card className="h-full gap-0 rounded-xl py-0" />}>
								<CardContent className="flex flex-col gap-3 px-5 py-6 text-left">
									<span className="flex items-center gap-2 font-mono text-xs font-medium tracking-wide uppercase">
										<span className={cn("[&_svg]:size-4", m.iconClass)}>{m.icon}</span>
										{m.label}
									</span>
									{m.locked ? (
										<span className="text-sm">
											<a href="#" className="text-primary">Add links</a> to your website and event
										</span>
									) : (
										<span className="flex items-baseline gap-2">
											<span className={cn("text-2xl font-semibold", m.valueClass)}>{m.value}</span>
											<span className="font-mono text-xs text-muted-foreground">{m.unit}</span>
										</span>
									)}
								</CardContent>
							</TooltipTrigger>
							{m.locked && (
								<TooltipContent>
									<a href="#" className="underline">Upgrade</a> to unlock the feature.
								</TooltipContent>
							)}
						</Tooltip>
					</CarouselItem>
				))}
			</CarouselContent>
		</Carousel>
	);
}
