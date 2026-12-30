import { toInterview } from "./transcript.ts";
import type { Draft } from "./types.ts";

/**
 * Fictional interviews, and a draft written by hand. The draft makes the kinds of mistakes a
 * language model can make, so the sample shows every verdict without needing an API key.
 */
export const sampleQuestion = "How do commuter students find somewhere to study between classes?";

export const sampleInterviews = [
  toInterview("p1", "Commuter 1, second year", `
Interviewer: Walk me through the last time you had a gap between classes.
Maya: Yesterday. I had three hours, so I went to the library, did a full lap of every floor, and there was nothing.
Interviewer: What did you do then?
Maya: I sat on the floor by an outlet for a bit. Honestly I pick where I sit by where the outlets are, not by how quiet it is. My laptop dies by noon.
Interviewer: Have you tried the room booking site?
Maya: Once. It's all taken by eight in the morning and half the rooms are empty when you walk past them.
Interviewer: How does that feel?
Maya: Annoying. You can see the empty chairs through the glass and you're not allowed in.
Interviewer: Would you use an app that showed free seats?
Maya: Maybe. I would not check it every time, but if it told me before I left class, sure.
`),
  toInterview("p2", "Commuter 2, fourth year", `
Interviewer: Tell me about the time between your classes.
Jordan: I'm on campus from nine to six because of the train, so I need somewhere to be. I have a routine now.
Interviewer: What is the routine?
Jordan: There's a hallway in the science building with a bench and a plug. Nobody goes there. I'm not telling you which floor.
Interviewer: How did you find it?
Jordan: By getting lost in first year. It took me months to find a spot that works, and nobody tells you these things.
Interviewer: So the library is too noisy for you?
Jordan: No, noise is fine, I wear headphones. It's the walking around looking that kills me. That's twenty minutes gone.
Interviewer: Do you ever just go home?
Jordan: I can't, it's an hour each way.
`),
  toInterview("p3", "Commuter 3, first year", `
Interviewer: Where do you usually go between classes?
Sana: My car, a lot of the time.
Interviewer: Why the car?
Sana: It's mine. I don't have to look for it, well, I do, but I know it's there. I eat lunch and do readings in it.
Interviewer: What about the library?
Sana: I tried in September. I walked around for ages looking for a seat and felt like everyone was watching me, so I left.
Interviewer: Would a map of quiet places help?
Sana: I don't need quiet. I need to know there's a seat before I walk all the way over there.
`),
  toInterview("p4", "Commuter 4, third year", `
Interviewer: How do you plan the gaps in your day?
Theo: I book a room on Sunday night for the whole week. It takes five minutes and then I don't think about it.
Interviewer: Does the booking site work well for you?
Theo: It works great if you know when it opens. New bookings open at midnight on Sunday, so I set an alarm.
Interviewer: Do you always use the rooms you book?
Theo: No, maybe half. If class runs late I just don't go. There's no button to give it back, or if there is I never found it.
Interviewer: And when you study, does it have to be quiet?
Theo: Yeah, I need silence. That's why I want a room and not a table.
`),
];

export const sampleDraft: Draft = {
  insights: [
    {
      statement: "Searching for a seat costs more than the seat is worth",
      support: [
        { interviewId: "p1", turn: 1, quote: "did a full lap of every floor, and there was nothing" },
        { interviewId: "p2", turn: 7, quote: "It's the walking around looking that kills me. That's twenty minutes gone." },
        { interviewId: "p3", turn: 5, quote: "I walked around for ages looking for a seat" },
      ],
      against: [{ interviewId: "p4", turn: 1, quote: "It takes five minutes and then I don't think about it" }],
    },
    {
      statement: "Booked rooms sit empty because giving one back is hard",
      support: [
        { interviewId: "p4", turn: 5, quote: "There's no button to give it back" },
        { interviewId: "p1", turn: 3, quote: "half the rooms are empty when you walk past them" },
      ],
      against: [],
    },
    {
      statement: "Students would check a seat-finding app every time",
      support: [
        { interviewId: "p1", turn: 9, quote: "I would check it every time, but if it told me before I left class, sure" },
        { interviewId: "p2", turn: 7, quote: "I'd download that app today if it existed" },
      ],
      against: [],
    },
    {
      statement: "Noise is what drives students out of the library",
      support: [{ interviewId: "p2", turn: 6, quote: "the library is too noisy for you" }],
      against: [
        { interviewId: "p2", turn: 7, quote: "noise is fine, I wear headphones" },
        { interviewId: "p3", turn: 7, quote: "I don't need quiet" },
      ],
    },
    {
      statement: "Power decides where people sit",
      support: [
        { interviewId: "p1", turn: 3, quote: "I pick where I sit by where the outlets are, not by how quiet it is" },
        { interviewId: "p2", turn: 3, quote: "a bench and a plug" },
      ],
      against: [],
    },
    {
      statement: "The good spots spread by luck, not by the school telling anyone",
      support: [
        { interviewId: "p2", turn: 5, quote: "It took me months to find a spot that works, and nobody tells you these things" },
      ],
      against: [],
    },
  ],
};
