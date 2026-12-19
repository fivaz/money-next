'use client';

import React from 'react';
import { DynamicIcon, dynamicIconImports, type IconName } from 'lucide-react/dynamic';
import { Scan } from 'lucide-react';

interface IconProps extends React.HTMLAttributes<SVGSVGElement> {
	name?: string;
}

export default function IconView({ name, ...props }: IconProps) {
	if (!name || !Object.prototype.hasOwnProperty.call(dynamicIconImports, name))
		return <Scan {...props} />;
	return <DynamicIcon key={name} name={name as IconName} {...props} />;
}
