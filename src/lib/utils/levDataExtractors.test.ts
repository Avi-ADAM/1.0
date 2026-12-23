/**
 * Unit tests for data extraction functions
 * These tests verify that extraction functions correctly transform GraphQL data
 */

import { describe, it, expect } from 'vitest';
import {
  extractPends,
  extractMtaha,
  extractFiapp,
  extractAsked,
  extractSuggestions,
  extractProjects,
  extractPmashes,
  extractWegets,
  extractHalukas,
  extractWelcome,
  extractTransfers,
  extractDecisions
} from './levDataExtractors';

describe('levDataExtractors', () => {
  describe('extractPends', () => {
    it('should return empty array when userData is null', () => {
      const result = extractPends(null);
      expect(result).toEqual([]);
    });

    it('should return empty array when projects_1s is missing', () => {
      const userData = { attributes: {} };
      const result = extractPends(userData);
      expect(result).toEqual([]);
    });

    it('should extract pends from projects', () => {
      const userData = {
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  pendms: {
                    data: [
                      {
                        id: 'pend1',
                        attributes: {
                          name: 'Test Pend',
                          users: [
                            {
                              users_permissions_user: { data: { id: 'user1' } },
                              what: true,
                              order: 1
                            }
                          ],
                          diun: [],
                          createdAt: '2024-01-01'
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractPends(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('pend1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].name).toBe('Test Pend');
      expect(result[0].users).toHaveLength(1);
      expect(result[0].priority).toBe(2); // 1 + 1 user
    });

    it('should handle missing optional fields', () => {
      const userData = {
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  pendms: {
                    data: [
                      {
                        id: 'pend1',
                        attributes: {
                          name: 'Test Pend'
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractPends(userData);
      expect(result).toHaveLength(1);
      expect(result[0].users).toEqual([]);
      expect(result[0].messages).toEqual([]);
      expect(result[0].priority).toBe(1);
    });
  });

  describe('extractMtaha', () => {
    it('should return empty array when userData is null', () => {
      const result = extractMtaha(null);
      expect(result).toEqual([]);
    });

    it('should return empty array when mesimabetahaliches is missing', () => {
      const userData = { attributes: {} };
      const result = extractMtaha(userData);
      expect(result).toEqual([]);
    });

    it('should extract missions in progress', () => {
      const userData = {
        attributes: {
          mesimabetahaliches: {
            data: [
              {
                id: 'mtaha1',
                attributes: {
                  name: 'Test Mission',
                  status: 'in_progress',
                  project: { data: { id: 'project1' } },
                  howmanyhoursalready: 5
                }
              }
            ]
          }
        }
      };

      const result = extractMtaha(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('mtaha1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].name).toBe('Test Mission');
      expect(result[0].progress).toBe(5);
      expect(result[0].priority).toBe(150);
    });
  });

  describe('extractFiapp', () => {
    it('should return empty array when userData is null', () => {
      const result = extractFiapp(null);
      expect(result).toEqual([]);
    });

    it('should extract approval requests from projects', () => {
      const userData = {
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  finiapruvals: {
                    data: [
                      {
                        id: 'fiapp1',
                        attributes: {
                          missname: 'Test Approval',
                          noofhours: 10,
                          vots: []
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractFiapp(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('fiapp1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].type).toBe('approval');
      expect(result[0].priority).toBe(2);
    });
  });

  describe('extractAsked', () => {
    it('should return empty array when userData is null', () => {
      const result = extractAsked(null);
      expect(result).toEqual([]);
    });

    it('should extract ask requests from projects', () => {
      const userData = {
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  asks: {
                    data: [
                      {
                        id: 'ask1',
                        attributes: {
                          createdAt: '2024-01-01',
                          users_permissions_user: { data: { id: 'user1' } },
                          vots: [],
                          chat: []
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractAsked(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('ask1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].userId).toBe('user1');
      expect(result[0].priority).toBe(3);
    });
  });

  describe('extractSuggestions', () => {
    it('should return empty array when userData is null', () => {
      const result = extractSuggestions(null);
      expect(result).toEqual([]);
    });

    it('should extract suggestions from skills', () => {
      const userData = {
        attributes: {
          skills: {
            data: [
              {
                id: 'skill1',
                attributes: {
                  open_missions: {
                    data: [
                      {
                        id: 'mission1',
                        attributes: {
                          skills: { data: [] },
                          tafkidims: { data: [] },
                          work_ways: { data: [] }
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractSuggestions(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('mission1');
      expect(result[0].type).toBe('suggestion');
      // A skill match scores 2 (calculateScore base); priority sorts by -score.
      expect(result[0].score).toBe(2);
      expect(result[0].priority).toBe(-2);
    });

    it('should extract suggestions from tafkidims', () => {
      const userData = {
        attributes: {
          tafkidims: {
            data: [
              {
                id: 'tafkid1',
                attributes: {
                  open_missions: {
                    data: [
                      {
                        id: 'mission2',
                        attributes: {
                          skills: { data: [] },
                          tafkidims: { data: [] },
                          work_ways: { data: [] }
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractSuggestions(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('mission2');
      expect(result[0].type).toBe('suggestion');
      // A role match scores 1 (calculateScore base).
      expect(result[0].score).toBe(1);
      expect(result[0].priority).toBe(-1);
    });

    it('should deduplicate missions from multiple sources', () => {
      const userData = {
        attributes: {
          skills: {
            data: [
              {
                id: 'skill1',
                attributes: {
                  open_missions: {
                    data: [
                      {
                        id: 'mission1',
                        attributes: {
                          skills: { data: [] },
                          tafkidims: { data: [] },
                          work_ways: { data: [] }
                        }
                      }
                    ]
                  }
                }
              }
            ]
          },
          tafkidims: {
            data: [
              {
                id: 'tafkid1',
                attributes: {
                  open_missions: {
                    data: [
                      {
                        id: 'mission1', // Same mission ID
                        attributes: {
                          skills: { data: [] },
                          tafkidims: { data: [] },
                          work_ways: { data: [] }
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractSuggestions(userData);
      expect(result).toHaveLength(1); // Should only have one entry
      expect(result[0].id).toBe('mission1');
      // One entry whose score adds both matches: role (1) + skill (+2).
      expect(result[0].score).toBe(3);
    });
  });

  describe('extractProjects', () => {
    it('should return empty array when userData is null', () => {
      const result = extractProjects(null);
      expect(result).toEqual([]);
    });

    it('should extract projects', () => {
      const userData = {
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  projectName: 'Test Project',
                  restime: 100,
                  profilePic: {
                    data: {
                      attributes: {
                        url: '/test.jpg'
                      }
                    }
                  },
                  user_1s: {
                    data: [{ id: 'user1' }, { id: 'user2' }]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractProjects(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('project1');
      expect(result[0].attributes.projectName).toBe('Test Project');
    });
  });
});

  describe('extractPmashes', () => {
    it('should return empty array when userData is null', () => {
      const result = extractPmashes(null);
      expect(result).toEqual([]);
    });

    it('should return empty array when projects_1s is missing', () => {
      const userData = { attributes: {} };
      const result = extractPmashes(userData);
      expect(result).toEqual([]);
    });

    it('should extract pmashes from projects', () => {
      const userData = {
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  pmashes: {
                    data: [
                      {
                        id: 'pmash1',
                        attributes: {
                          name: 'Test Resource',
                          kindOf: 'material',
                          price: 100,
                          hm: 5,
                          createdAt: '2024-01-01',
                          users: [],
                          diun: []
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractPmashes(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('pmash1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].resourceType).toBe('material');
      expect(result[0].priority).toBe(5);
      expect(result[0].name).toBe('Test Resource');
      expect(result[0].price).toBe(100);
    });
  });

  describe('extractWegets', () => {
    it('should return empty array when userData is null', () => {
      const result = extractWegets(null);
      expect(result).toEqual([]);
    });

    it('should extract maaps from projects', () => {
      const userData = {
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  maaps: {
                    data: [
                      {
                        id: 'maap1',
                        attributes: {
                          name: 'Test Maap',
                          createdAt: '2024-01-01',
                          vots: []
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractWegets(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('maap1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].requestType).toBe('maap');
      expect(result[0].priority).toBe(6);
    });

    // The card must show the number voteOnMaap files, or the yes is on another one.
    it('reads the terms of a member’s own proposal from its pmash', () => {
      const maap = {
        id: 'm1',
        attributes: {
          name: 'chairs',
          sp: { data: { id: 's1', attributes: { myp: 0, unit: 1 } } },
          pmash: { data: { id: 'p1', attributes: { kindOf: 'perUnit', hm: 10, easy: 30 } } }
        }
      };
      const userData = { attributes: { projects_1s: { data: [{ id: '1', attributes: { maaps: { data: [maap] } } }] } } };
      expect(extractWegets(userData)[0]).toMatchObject({
        kindOf: 'perUnit',
        unit: 10,
        standing: { kindOf: 'perUnit', price: 30, units: 10 }
      });
    });

    // Askms (resource offers received) are the asked-resources card's, not a weget.
    it('leaves askms to extractAskedResources', () => {
      const userData = {
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  askms: {
                    data: [
                      {
                        id: 'askm1',
                        attributes: {
                          createdAt: '2024-01-01',
                          vots: [],
                          chat: [],
                          users_permissions_user: { data: { id: 'user1' } }
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      expect(extractWegets(userData)).toEqual([]);
    });
  });

  describe('extractHalukas', () => {
    it('should return empty array when userData is null', () => {
      const result = extractHalukas(null);
      expect(result).toEqual([]);
    });

    // A profit-split proposal is a tosplit; its priority grows with the votes on it.
    it('should extract split proposals (tosplits) from projects', () => {
      const userData = {
        id: 'user1',
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  tosplits: {
                    data: [
                      {
                        id: 'tosplit1',
                        attributes: {
                          name: 'Q1 split',
                          vots: [{ what: true }],
                          halukas: { data: [{ id: 'haluka1' }] },
                          hervachti: []
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractHalukas(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('tosplit1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].name).toBe('Q1 split');
      expect(result[0].priority).toBe(2);
      expect(result[0].halukot).toEqual([{ id: 'haluka1' }]);
    });
  });

  describe('extractWelcome', () => {
    it('should return empty array when userData is null', () => {
      const result = extractWelcome(null);
      expect(result).toEqual([]);
    });

    it('should extract welcome messages', () => {
      const userData = {
        attributes: {
          welcom_tops: {
            data: [
              {
                id: 'welcome1',
                attributes: {
                  clicked: false,
                  project: {
                    data: {
                      id: 'project1',
                      attributes: {
                        descripFor: 'Welcome to our project!',
                        publicDescription: 'Public description'
                      }
                    }
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractWelcome(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('welcome1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].message).toBe('Welcome to our project!');
      expect(result[0].priority).toBe(1);
    });
  });

  describe('extractTransfers', () => {
    it('should return empty array when userData is null', () => {
      const result = extractTransfers(null);
      expect(result).toEqual([]);
    });

    // A transfer is a haluka between two members; only the sender's and the receiver's.
    it('should extract the transfers the user sends or receives', () => {
      const userData = {
        id: 'user1',
        attributes: {
          username: 'me',
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  halukas: {
                    data: [
                      {
                        id: 'haluka1',
                        attributes: {
                          amount: 250,
                          usersend: { data: { id: 'user1' } },
                          userrecive: { data: { id: 'user2' } }
                        }
                      },
                      {
                        id: 'haluka2',
                        attributes: {
                          amount: 99,
                          usersend: { data: { id: 'user3' } },
                          userrecive: { data: { id: 'user2' } }
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractTransfers(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('haluka1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].amount).toBe(250);
      expect(result[0].kind).toBe('send');
      expect(result[0].priority).toBe(1);
    });
  });

  describe('extractDecisions', () => {
    it('should return empty array when userData is null', () => {
      const result = extractDecisions(null);
      expect(result).toEqual([]);
    });

    it('should extract decisions from projects', () => {
      const userData = {
        attributes: {
          projects_1s: {
            data: [
              {
                id: 'project1',
                attributes: {
                  decisions: {
                    data: [
                      {
                        id: 'decision1',
                        attributes: {
                          kind: 'budget_approval',
                          createdAt: '2024-01-01',
                          vots: []
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        }
      };

      const result = extractDecisions(userData);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('decision1');
      expect(result[0].projectId).toBe('project1');
      expect(result[0].decision).toBe('budget_approval');
      expect(result[0].priority).toBe(10);
    });
  });
