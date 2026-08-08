export const TAKUMI_BANNER = `
 _____  ___   _  __ _ _   _ __  __ _
|_   _|/ _ \\ | |/ /| | | | |  \/  |_|
  | | | | | || ' / | | | | | |\/| | |
  | | | |_| || . \\ | | |_| | |  | | |
  |_|  \\___/ |_|\\_\\|_|\\___/|_|  |_|_|

                 T A K U M I
                 TAKUMI

        Engineering craftsmanship for AI coding agents
`;

export function printTakumiBanner(print: (text: string) => void = console.log): void {
  print(TAKUMI_BANNER);
}
