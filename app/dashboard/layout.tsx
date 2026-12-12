import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import '../globals.css';
import Aside from '@/layout/DashBoard/Aside/Aside';
import AuthProvider from '@/layout/AuthProvider/AuthProvider';

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin'],
});

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
});

export const metadata: Metadata = {
	title: 'FBS Intelligence',
	description: 'FBS Intelligence',
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html
			lang='en'
			className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
		>
			<AuthProvider>
				<body className='min-h-full flex flex-col'>
					<div className='min-h-full flex flex-row'>
						<Aside />
						<main
							className='main min-w-0'
							style={{
								flex: 1,
							}}
						>
							{children}
						</main>
					</div>
				</body>
			</AuthProvider>
		</html>
	);
}
