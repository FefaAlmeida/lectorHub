import {
 Box,
 Container,
 Heading,
 Text,
 VStack,
 SimpleGrid,
 Flex,
 Icon,
} from "@chakra-ui/react";
import { useState } from "react";
import FadeIn from "@/components/ui/fade-in";
import { LuSearch, LuClock, LuStar } from "react-icons/lu";
import { PRIMARY_COLOR } from "@/components/cliente/tema";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
// Mesmo vinho do resto do sistema. A landing usava #7A3131, um tom só dela.
const ACCENT = PRIMARY_COLOR;

// A seção pergunta "por que usar", então cada cartão responde com o ganho — o
// que muda para o leitor — e a descrição explica como o sistema entrega isso.
// Antes os títulos nomeavam funcionalidades ("Busca no acervo", "Empréstimo
// pelo site"), que é resposta para "o que tem", não para "por quê".
const FEATURES = [
 {
  icon: LuSearch,
  title: "Sem viagem perdida",
  desc:
   "O acervo mostra na hora o que está na estante e o que já foi emprestado. Você só vai até a biblioteca quando o livro está lá.",
 },
 {
  icon: LuClock,
  title: "O prazo não te pega de surpresa",
  desc:
   "Cada empréstimo mostra quantos dias faltam para devolver. Você enxerga o atraso antes que ele bloqueie o seu próximo pedido.",
 },
 {
  icon: LuStar,
  title: "Escolha pela opinião de quem leu",
  desc:
   "Notas e comentários de outros leitores, com selo para quem realmente pegou aquele livro emprestado.",
 },
];

function FeatureCard({ item }) {
 const [hover, setHover] = useState(false);

 return (
  <Box
   as="article"
   onMouseEnter={() => setHover(true)}
   onMouseLeave={() => setHover(false)}
   bg="#FAF9F6"
   border="1px solid"
   borderColor={hover ? "transparent" : "#EFEBE3"}
   borderTopLeftRadius="6px"
   borderTopRightRadius="28px"
   borderBottomLeftRadius="28px"
   borderBottomRightRadius="6px"
   p={{ base: 8, md: 10 }}
   h="full"
   transform={
    hover ? "translateY(-8px) rotate(-0.4deg)" : "translateY(0) rotate(0deg)"
   }
   boxShadow={
    hover
     ? "0 24px 48px -24px rgba(74, 14, 23, 0.35)"
     : "0 1px 2px rgba(0,0,0,0.03)"
   }
   transition={`transform 0.55s ${EASE}, box-shadow 0.55s ${EASE}, border-color 0.4s ${EASE}`}
   css={{
    "@media (prefers-reduced-motion: reduce)": {
     transform: "none !important",
     transition: "none !important",
    },
   }}
  >
   <VStack align="center" gap={5}>
    {/* Ícone sempre em vinho — era cinza e só virava vinho no hover */}
    <Flex
     w={14}
     h={14}
     borderRadius="full"
     align="center"
     justify="center"
     border="1.5px solid"
     borderColor={hover ? ACCENT : "#E4DED2"}
     color={ACCENT}
     transform={hover ? "scale(1.06)" : "scale(1)"}
     transition={`all 0.4s ${EASE}`}
    >
     <Icon as={item.icon} w={6} h={6} />
    </Flex>

    {/* Linha decorativa centralizada (agora depois do ícone) */}
    <Box
     alignSelf="center"
     w={hover ? "40px" : "0px"}
     h="2px"
     bg={ACCENT}
     transition={`width 0.45s ${EASE}`}
    />

    {/* `w="full"` porque o VStack centraliza por align-items, o que encolhe o
        bloco até o tamanho do texto — a segunda linha do título ficava
        alinhada à esquerda sob a primeira, não centralizada.

        `minH` de duas linhas iguala a caixa do título nos três cartões: com
        altura livre, "Sem viagem perdida" (uma linha) empurrava sua descrição
        para cima e ela desalinhava das vizinhas. */}
    <Heading
     w="full"
     minH="2.6em"
     fontSize="xl"
     fontWeight="semibold"
     color="gray.900"
     fontFamily="Georgia, 'Source Serif Pro', ui-serif, serif"
     lineHeight="1.3"
     textAlign="center"
    >
     {item.title}
    </Heading>

    <Text w="full" color="gray.600" lineHeight="tall" fontSize="md" textAlign="center">
     {item.desc}
    </Text>
   </VStack>
  </Box>
 );
}

export default function Features() {
 return (
  <Box
   id="beneficios"
   py={{ base: 20, md: 32 }}
   position="relative"
   zIndex={1}
   boxShadow="0 -8px 24px -12px rgba(0,0,0,0.15)"
   scrollMarginTop="80px"
  >
   <Container maxW="6xl">
    <VStack gap={20}>
     <FadeIn>
      <VStack gap={4} textAlign="center" maxW="2xl" mx="auto" p={50}>
       <Heading
        fontSize={{ base: "3xl", md: "5xl" }}
        fontWeight="600"
        letterSpacing="tight"
        lineHeight={1}
        color={"gray.800"}
       >
        Por que usar o Lector Hub?
       </Heading>
       <Text color="gray.600" fontSize="lg" lineHeight="relaxed" mt={1}>
        O que muda na sua rotina quando o acervo, os pedidos e os prazos de
        devolução ficam todos num lugar só.
       </Text>
      </VStack>
     </FadeIn>

     <SimpleGrid columns={{ base: 1, md: 3 }} gap={{ base: 8, md: 10 }} w="full">
      {FEATURES.map((item, i) => (
       <FadeIn key={item.title} delay={0.12 * (i + 1)}>
        <FeatureCard item={item} />
       </FadeIn>
      ))}
     </SimpleGrid>
    </VStack>
   </Container>
  </Box>
 );
}
