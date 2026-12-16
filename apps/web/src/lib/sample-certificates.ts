import type { CertificateState, CertificateStatus, IssuedCertificate } from "@/lib/certificate-types";
import { CERTIFICATE_TEMPLATES } from "@/lib/certificate-templates";

const RECIPIENTS = [
	{ id: "01m8h1m9s346q3d25vt4f5v37e", name: "Ishaan Gupta" },
	{ id: "01m8h13s3e28jt97kb6cq643dz", name: "Kavya Reddy" },
	{ id: "01m8h1vmxxqkfbf5kznwj47tan", name: "Arjun Nair" },
	{ id: "01m8h19zt24mnpzx45hy43kwjr", name: "Sneha Iyer" },
	{ id: "01m8h1p1xpa7z3dj8fssz5awsh", name: "Rohan Mehta" },
	{ id: "01m8h18vhtpre95b9ee0zbgj09", name: "Ananya Das" },
	{ id: "01m8h1tqm83xssss6ys3c4dwa7", name: "Rahul Verma" },
	{ id: "01m8h1n36096q14dr9gpqy77zx", name: "Priya Patel" },
	{ id: "01m8h1yyk596ngya1dq91k5gqa", name: "Vikram Singh" },
	{ id: "01m8h1penecfseczp11hygcpwp", name: "Meera Joshi" },
	{ id: "01m8h1q5e6eycndy0yp57rcybv", name: "Aditya Rao" },
	{ id: "01m8h1n5sxs5aa819x9yp98106", name: "Neha Kulkarni" },
	{ id: "01m8h18vcd1gdjfmgt83pxt891", name: "Karan Malhotra" },
	{ id: "01m8h1wb09b9y73my63fch26w1", name: "Divya Menon" },
	{ id: "01m8h14wmchwyfgcw8t7swm4fv", name: "Siddharth Bose" },
	{ id: "01m8h14dk79q9g8xe6szaeavsn", name: "Pooja Chatterjee" },
	{ id: "01m8h1tcpm5q1nxw1rnj47e65g", name: "Aarav Kapoor" },
	{ id: "01m8h1h2bh8vgs9zm5h3bv4h15", name: "Ishita Banerjee" },
	{ id: "01m8h1g5e4g7x0nth82f7ag3bc", name: "Nikhil Pillai" },
	{ id: "01m8h1kkdjwbhp1g201cyfw6vz", name: "Tanvi Shah" },
];

const ISSUE_DATE = new Date(2026, 10, 28);

function stateFor(index: number): CertificateState {
	if (index % 9 === 8) return "rejected";
	if (index % 5 === 4) return "pending_approval";
	return "issued";
}

// later recipients have progressed less far through the funnel; unapproved ones never reach it
function statusFor(index: number): CertificateStatus {
	const state = stateFor(index);
	const isApproved = state === "issued";
	return {
		state,
		isEmailed: isApproved && index % 7 !== 6,
		isViewed: isApproved && index % 3 !== 2,
		isShared: isApproved && index % 4 === 0,
		isAddedToProfile: isApproved && index % 6 === 0,
	};
}

// ponytail: static sample until issued certificates come from the API
export const SAMPLE_CERTIFICATES: IssuedCertificate[] = RECIPIENTS.map(({ id, name }, i) => ({
	id,
	name,
	recipientEmail: `${name.toLowerCase().replace(" ", ".")}@example.com`,
	templateName: CERTIFICATE_TEMPLATES[0]?.name ?? "",
	createdAt: ISSUE_DATE,
	status: statusFor(i),
	expiresAt: i % 5 === 0 ? new Date(2027, 10, 28) : undefined,
}));

